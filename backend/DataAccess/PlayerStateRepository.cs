using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class PlayerStateRepository : BaseRepository<PlayerState, PlayerStateEntity, IMapper<PlayerState, PlayerStateEntity>>, IPlayerStateRepository
{
    public PlayerStateRepository(AppDbContext repositoryDbContext, IMapper<PlayerState, PlayerStateEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
