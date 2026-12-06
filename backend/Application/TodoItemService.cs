using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using Domain;

namespace Application;

public class TodoItemService(
    ITodoItemRepository todoItemRepository,
    ITimerStateRepository timerStateRepository,
    IPomodoroSettingsRepository pomodoroSettingsRepository,
    IBaseUow uow,
    IBoardNotifier boardNotifier,
    TimeProvider timeProvider)
    : BaseService<TodoItem, ITodoItemRepository>(uow, todoItemRepository), ITodoItemService
{
    private const int DoneListLimit = 50;

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetOpenAsync(Guid userId)
    {
        return MethodResponse<IReadOnlyList<TodoItem>>.Success(await ServiceRepository.GetOpenAsync(userId));
    }

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetDoneAsync(Guid userId)
    {
        return MethodResponse<IReadOnlyList<TodoItem>>.Success(await ServiceRepository.GetDoneAsync(userId, DoneListLimit));
    }

    public override async Task<IMethodResponse<TodoItem>> CreateAsync(TodoItem entity, Guid actor = default)
    {
        entity.IsDone = false;
        entity.CompletedAt = null;
        entity.SortOrder = await ServiceRepository.GetNextSortOrderAsync(actor);

        var validation = entity.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var created = await base.CreateAsync(entity, actor);
        if (created.Successful)
        {
            await NotifyTodosAsync(actor);
        }

        return created;
    }

    public override async Task<IMethodResponse<TodoItem>> UpdateAsync(Guid id, TodoItem entity, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, actor);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        // BaseRepository would fall back to the token of the loaded row, which always matches.
        var tokenError = UserRows.CheckConcurrencyToken(expectedConcurrencyToken, todo.ConcurrencyToken);
        if (tokenError != null)
        {
            return MethodResponse<TodoItem>.Failure(tokenError);
        }

        todo.Title = entity.Title;
        todo.Notes = entity.Notes;
        todo.EstimatedPomodoros = entity.EstimatedPomodoros;

        var validation = todo.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var updated = await base.UpdateAsync(id, todo, expectedConcurrencyToken, actor);
        if (updated.Successful)
        {
            await NotifyTodosAsync(actor);
        }

        return updated;
    }

    public override async Task<IMethodResponse<bool>> RemoveAsync(Guid id, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var removed = await ServiceRepository.RemoveAsync(id, expectedConcurrencyToken, actor);
        if (!removed.Successful)
        {
            return removed;
        }

        var cleared = await ClearActiveTodoAsync(id, actor);
        if (!cleared.Successful)
        {
            return MethodResponse<bool>.Failure(cleared.Error!);
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<bool>.Failure(saved.Error!);
        }

        await NotifyAsync(cleared.Value, actor);
        return removed;
    }

    public async Task<IMethodResponse<TodoItem>> CompleteAsync(Guid id, Guid userId)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, userId);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        todo.Complete(timeProvider.GetUtcNow());

        var cleared = await ClearActiveTodoAsync(id, userId);
        if (!cleared.Successful)
        {
            return MethodResponse<TodoItem>.Failure(cleared.Error!);
        }

        var saved = await SaveAsync(todo, userId);
        if (saved.Successful)
        {
            await NotifyAsync(cleared.Value, userId);
        }

        return saved;
    }

    public async Task<IMethodResponse<TodoItem>> ReopenAsync(Guid id, Guid userId)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, userId);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        if (todo.IsDone)
        {
            todo.Reopen(await ServiceRepository.GetNextSortOrderAsync(userId));
        }

        var saved = await SaveAsync(todo, userId);
        if (saved.Successful)
        {
            await NotifyTodosAsync(userId);
        }

        return saved;
    }

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> ReorderAsync(IReadOnlyList<Guid> ids, Guid userId)
    {
        var open = await ServiceRepository.GetOpenAsync(userId);
        if (ids.Count != open.Count || !ids.ToHashSet().SetEquals(open.Select(todo => todo.Id)))
        {
            return MethodResponse<IReadOnlyList<TodoItem>>.Failure(new Error(
                DomainValidation.InvalidReferenceCode,
                "The order must list every open task exactly once."));
        }

        var byId = open.ToDictionary(todo => todo.Id);
        for (var index = 0; index < ids.Count; index++)
        {
            var todo = byId[ids[index]];
            if (todo.SortOrder == index)
            {
                continue;
            }

            todo.SortOrder = index;
            var staged = await ServiceRepository.UpdateAsync(todo.Id, todo, todo.ConcurrencyToken, userId);
            if (!staged.Successful)
            {
                return MethodResponse<IReadOnlyList<TodoItem>>.Failure(staged.Error!);
            }
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<IReadOnlyList<TodoItem>>.Failure(saved.Error!);
        }

        var reordered = await ServiceRepository.GetOpenAsync(userId);
        await boardNotifier.TodosChangedAsync(userId, reordered);
        return MethodResponse<IReadOnlyList<TodoItem>>.Success(reordered);
    }

    private async Task<IMethodResponse<TodoItem>> SaveAsync(TodoItem todo, Guid userId)
    {
        var validation = todo.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var staged = await ServiceRepository.UpdateAsync(todo.Id, todo, todo.ConcurrencyToken, userId);
        if (!staged.Successful)
        {
            return staged;
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful ? staged : MethodResponse<TodoItem>.Failure(saved.Error!);
    }

    // Stages clearing the timer's active task when it is this task; the value is the staged timer, or null.
    private async Task<IMethodResponse<TimerState?>> ClearActiveTodoAsync(Guid todoId, Guid userId)
    {
        var timer = await UserRows.FindAsync(timerStateRepository, userId);
        if (timer?.ActiveTodoId != todoId)
        {
            return MethodResponse<TimerState?>.Success(null);
        }

        timer.ActiveTodoId = null;
        var staged = await timerStateRepository.UpdateAsync(timer.Id, timer, timer.ConcurrencyToken, userId);
        return staged.Successful
            ? MethodResponse<TimerState?>.Success(staged.Value)
            : MethodResponse<TimerState?>.Failure(staged.Error!);
    }

    private async Task NotifyAsync(TimerState? clearedTimer, Guid userId)
    {
        await NotifyTodosAsync(userId);
        if (clearedTimer == null)
        {
            return;
        }

        var settings = await UserRows.GetOrCreateAsync(pomodoroSettingsRepository, ServiceUow, userId);
        if (settings.Successful)
        {
            await boardNotifier.TimerChangedAsync(userId, new TimerSnapshot(clearedTimer, settings.Value!, timeProvider.GetUtcNow()));
        }
    }

    private async Task NotifyTodosAsync(Guid userId)
    {
        await boardNotifier.TodosChangedAsync(userId, await ServiceRepository.GetOpenAsync(userId));
    }
}
