using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;
using Microsoft.EntityFrameworkCore;

namespace DataAccess;

public class TimerStateRepository : BaseRepository<TimerState, TimerStateEntity, IMapper<TimerState, TimerStateEntity>>, ITimerStateRepository
{
    public TimerStateRepository(AppDbContext repositoryDbContext, IMapper<TimerState, TimerStateEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }

    public async Task<IReadOnlyList<TimerState>> GetExpiredAsync(DateTimeOffset now, int count)
    {
        var entities = await GetQuery()
            .Where(e => e.Status == TimerStatus.Running && e.EndsAt <= now)
            .OrderBy(e => e.EndsAt)
            .Take(count)
            .ToListAsync();

        return RepositoryMapper.Map(entities)!.ToList();
    }
}
