using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;
using Microsoft.EntityFrameworkCore;

namespace DataAccess;

public class PlayerStateRepository : BaseRepository<PlayerState, PlayerStateEntity, IMapper<PlayerState, PlayerStateEntity>>, IPlayerStateRepository
{
    public PlayerStateRepository(AppDbContext repositoryDbContext, IMapper<PlayerState, PlayerStateEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }

    public async Task<IReadOnlyList<PlayerState>> GetBySourceAsync(Guid sourceId)
    {
        var entities = await GetQuery()
            .Where(e => e.CurrentSourceId == sourceId)
            .ToListAsync();

        return RepositoryMapper.Map(entities)!.ToList();
    }
}
