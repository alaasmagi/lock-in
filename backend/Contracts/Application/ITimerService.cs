using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

public interface ITimerService : IBaseService<TimerState>
{
    Task<IMethodResponse<TimerSnapshot>> GetForUserAsync(Guid userId);

    Task<IMethodResponse<TimerSnapshot>> StartAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> PauseAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> ResumeAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> SkipAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> ResetAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<TimerSnapshot>> SetActiveTodoAsync(Guid userId, Guid? todoId, string? expectedConcurrencyToken);

    // Applies expire to every running timer whose phase has ended; returns how many were moved on.
    Task<int> ExpireDueAsync();
}
