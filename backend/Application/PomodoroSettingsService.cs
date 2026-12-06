using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using Domain;

namespace Application;

public class PomodoroSettingsService(
    IPomodoroSettingsRepository pomodoroSettingsRepository,
    ITimerStateRepository timerStateRepository,
    IBaseUow uow,
    IBoardNotifier boardNotifier,
    TimeProvider timeProvider)
    : BaseService<PomodoroSettings, IPomodoroSettingsRepository>(uow, pomodoroSettingsRepository), IPomodoroSettingsService
{
    public Task<IMethodResponse<PomodoroSettings>> GetForUserAsync(Guid userId)
    {
        return UserRows.GetOrCreateAsync(ServiceRepository, ServiceUow, userId);
    }

    public async Task<IMethodResponse<PomodoroSettings>> UpdateForUserAsync(PomodoroSettings settings, string? expectedConcurrencyToken, Guid userId)
    {
        var existing = await GetForUserAsync(userId);
        if (!existing.Successful)
        {
            return existing;
        }

        var current = existing.Value!;
        var tokenError = UserRows.CheckConcurrencyToken(expectedConcurrencyToken, current.ConcurrencyToken);
        if (tokenError != null)
        {
            return MethodResponse<PomodoroSettings>.Failure(tokenError);
        }

        current.FocusMinutes = settings.FocusMinutes;
        current.ShortBreakMinutes = settings.ShortBreakMinutes;
        current.LongBreakMinutes = settings.LongBreakMinutes;
        current.LongBreakEvery = settings.LongBreakEvery;
        current.AutoStartBreaks = settings.AutoStartBreaks;
        current.AutoStartFocus = settings.AutoStartFocus;

        var validation = current.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var staged = await ServiceRepository.UpdateAsync(current.Id, current, expectedConcurrencyToken, userId);
        if (!staged.Successful)
        {
            return staged;
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<PomodoroSettings>.Failure(saved.Error!);
        }

        await boardNotifier.SettingsChangedAsync(userId, staged.Value!);
        // The timer shows LongBreakEvery and, while idle, the phase length from the settings.
        var timer = await UserRows.FindAsync(timerStateRepository, userId);
        if (timer != null)
        {
            await boardNotifier.TimerChangedAsync(userId, new TimerSnapshot(timer, staged.Value!, timeProvider.GetUtcNow()));
        }

        return staged;
    }
}
