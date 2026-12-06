using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using Domain;

namespace Application;

public class TimerService(
    ITimerStateRepository timerStateRepository,
    IPomodoroSettingsRepository pomodoroSettingsRepository,
    IFocusSessionRepository focusSessionRepository,
    ITodoItemRepository todoItemRepository,
    IBaseUow uow,
    IBoardNotifier boardNotifier,
    TimeProvider timeProvider)
    : BaseService<TimerState, ITimerStateRepository>(uow, timerStateRepository), ITimerService
{
    private const int ExpiryBatchSize = 100;

    public async Task<IMethodResponse<TimerSnapshot>> GetForUserAsync(Guid userId)
    {
        var settings = await UserRows.GetOrCreateAsync(pomodoroSettingsRepository, ServiceUow, userId);
        if (!settings.Successful)
        {
            return MethodResponse<TimerSnapshot>.Failure(settings.Error!);
        }

        var timer = await UserRows.GetOrCreateAsync(ServiceRepository, ServiceUow, userId);
        return timer.Successful
            ? MethodResponse<TimerSnapshot>.Success(new TimerSnapshot(timer.Value!, settings.Value!, timeProvider.GetUtcNow()))
            : MethodResponse<TimerSnapshot>.Failure(timer.Error!);
    }

    public Task<IMethodResponse<TimerSnapshot>> StartAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, (timer, settings) => WithoutSession(timer.Start(settings, timeProvider)));
    }

    public Task<IMethodResponse<TimerSnapshot>> PauseAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, (timer, _) => WithoutSession(timer.Pause(timeProvider)));
    }

    public Task<IMethodResponse<TimerSnapshot>> ResumeAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, (timer, _) => WithoutSession(timer.Resume(timeProvider)));
    }

    public Task<IMethodResponse<TimerSnapshot>> SkipAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, (timer, settings) => Task.FromResult(timer.Skip(settings, timeProvider)));
    }

    public Task<IMethodResponse<TimerSnapshot>> ResetAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, (timer, _) =>
        {
            timer.Reset();
            return Task.FromResult<IMethodResponse<FocusSession?>>(MethodResponse<FocusSession?>.Success(null));
        });
    }

    public Task<IMethodResponse<TimerSnapshot>> SetActiveTodoAsync(Guid userId, Guid? todoId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, async (timer, _) =>
        {
            if (todoId != null)
            {
                var todo = await todoItemRepository.GetByIdAsync(todoId.Value, userId);
                if (!todo.Successful || todo.Value!.IsDone)
                {
                    return MethodResponse<FocusSession?>.Failure(new Error(
                        DomainValidation.InvalidReferenceCode,
                        "The active task must be one of your open tasks."));
                }
            }

            timer.ActiveTodoId = todoId;
            return MethodResponse<FocusSession?>.Success(null);
        });
    }

    private async Task<IMethodResponse<TimerSnapshot>> ApplyAsync(
        Guid userId,
        string? expectedConcurrencyToken,
        Func<TimerState, PomodoroSettings, Task<IMethodResponse<FocusSession?>>> command)
    {
        var current = await GetForUserAsync(userId);
        if (!current.Successful)
        {
            return current;
        }

        var (timer, settings, _) = current.Value!;
        // Checked before the command, so a stale client gets 412 rather than a transition error.
        var tokenError = UserRows.CheckConcurrencyToken(expectedConcurrencyToken, timer.ConcurrencyToken);
        if (tokenError != null)
        {
            return MethodResponse<TimerSnapshot>.Failure(tokenError);
        }

        var result = await command(timer, settings);
        if (!result.Successful)
        {
            return MethodResponse<TimerSnapshot>.Failure(result.Error!);
        }

        var saved = await SaveAsync(timer, settings, result.Value, expectedConcurrencyToken);
        if (saved.Successful)
        {
            await boardNotifier.TimerChangedAsync(userId, saved.Value!);
        }

        return saved;
    }

    public async Task<int> ExpireDueAsync()
    {
        var expired = 0;
        // One batch per call; the job calls again every second, so a larger backlog drains over a few ticks.
        foreach (var timer in await ServiceRepository.GetExpiredAsync(timeProvider.GetUtcNow(), ExpiryBatchSize))
        {
            if (await ExpireAsync(timer))
            {
                expired++;
            }
        }

        return expired;
    }

    private async Task<bool> ExpireAsync(TimerState timer)
    {
        var settings = await UserRows.GetOrCreateAsync(pomodoroSettingsRepository, ServiceUow, timer.UserId);
        if (!settings.Successful)
        {
            return false;
        }

        var token = timer.ConcurrencyToken;
        var expired = timer.Expire(settings.Value!, timeProvider);
        if (!expired.Successful)
        {
            return false;
        }

        // A command that saved first changed the token or logged this phase, so the save fails and the command wins.
        var saved = await SaveAsync(timer, settings.Value!, expired.Value, token);
        if (saved.Successful)
        {
            await boardNotifier.TimerChangedAsync(timer.UserId, saved.Value!);
        }

        return saved.Successful;
    }

    private async Task<IMethodResponse<TimerSnapshot>> SaveAsync(TimerState timer, PomodoroSettings settings, FocusSession? session, string? expectedConcurrencyToken)
    {
        var staged = await ServiceRepository.UpdateAsync(timer.Id, timer, expectedConcurrencyToken, timer.UserId);
        if (!staged.Successful)
        {
            return MethodResponse<TimerSnapshot>.Failure(staged.Error!);
        }

        if (session != null)
        {
            var created = await focusSessionRepository.CreateAsync(session, timer.UserId);
            if (!created.Successful)
            {
                return MethodResponse<TimerSnapshot>.Failure(created.Error!);
            }
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful
            ? MethodResponse<TimerSnapshot>.Success(new TimerSnapshot(staged.Value!, settings, timeProvider.GetUtcNow()))
            : MethodResponse<TimerSnapshot>.Failure(saved.Error!);
    }

    private static Task<IMethodResponse<FocusSession?>> WithoutSession(IMethodResponse<TimerState> result)
    {
        return Task.FromResult<IMethodResponse<FocusSession?>>(result.Successful
            ? MethodResponse<FocusSession?>.Success(null)
            : MethodResponse<FocusSession?>.Failure(result.Error!));
    }
}
