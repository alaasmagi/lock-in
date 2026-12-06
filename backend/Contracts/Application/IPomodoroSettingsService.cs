using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

public interface IPomodoroSettingsService : IBaseService<PomodoroSettings>
{
    Task<IMethodResponse<PomodoroSettings>> GetForUserAsync(Guid userId);

    Task<IMethodResponse<PomodoroSettings>> UpdateForUserAsync(PomodoroSettings settings, string? expectedConcurrencyToken, Guid userId);
}
