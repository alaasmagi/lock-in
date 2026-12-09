using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface ITimerStateRepository : IBaseRepository<TimerState>, IBaseRepositoryUserData
{
    // Not scoped to a user: the expiry job processes every user's timer.
    Task<IReadOnlyList<TimerState>> GetExpiredAsync(DateTimeOffset now, int count);
}
