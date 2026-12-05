using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class TimerStateRepository : BaseRepository<TimerState, TimerStateEntity, IMapper<TimerState, TimerStateEntity>>, ITimerStateRepository
{
    public TimerStateRepository(AppDbContext repositoryDbContext, IMapper<TimerState, TimerStateEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
