using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface IPlayerStateRepository : IBaseRepository<PlayerState>, IBaseRepositoryUserData
{
    // Not scoped to a user: a source change affects every user's player.
    Task<IReadOnlyList<PlayerState>> GetBySourceAsync(Guid sourceId);
}
