using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class MusicSourceRepository : BaseRepository<MusicSource, MusicSourceEntity, IMapper<MusicSource, MusicSourceEntity>>, IMusicSourceRepository
{
    public MusicSourceRepository(AppDbContext repositoryDbContext, IMapper<MusicSource, MusicSourceEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
