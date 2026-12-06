using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

/// <summary>
/// Runs the user's player commands; every command needs the current player concurrency token.
/// </summary>
public interface IPlayerStateService : IBaseService<PlayerState>
{
    Task<IMethodResponse<PlayerState>> GetForUserAsync(Guid userId);

    Task<IMethodResponse<PlayerState>> SelectSourceAsync(Guid userId, Guid sourceId, string? expectedConcurrencyToken);

    Task<IMethodResponse<PlayerState>> PlayAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<PlayerState>> PauseAsync(Guid userId, string? expectedConcurrencyToken);

    Task<IMethodResponse<PlayerState>> SetVolumeAsync(Guid userId, int volume, string? expectedConcurrencyToken);
}
