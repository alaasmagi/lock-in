using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

/// <summary>
/// Runs the user's timer commands; every command needs the current timer concurrency token.
/// </summary>
public interface ITimerService : IBaseService<TimerState>
{
    Task<IMethodResponse<TimerSnapshot>> GetForUserAsync(Guid userId);

    Task<IMethodResponse<TimerSnapshot>> StartAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> PauseAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> ResumeAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> SkipAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> ResetAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> SetActiveTodoAsync(Guid userId, Guid? todoId, string? expectedConcurrencyToken);
}
