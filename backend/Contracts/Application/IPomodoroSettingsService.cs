using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

/// <summary>
/// The user's pomodoro settings; the default row is created on the first read.
/// </summary>
public interface IPomodoroSettingsService : IBaseService<PomodoroSettings>
{
    Task<IMethodResponse<PomodoroSettings>> GetForUserAsync(Guid userId);

    Task<IMethodResponse<PomodoroSettings>> UpdateForUserAsync(PomodoroSettings settings, string? expectedConcurrencyToken, Guid userId);
}
