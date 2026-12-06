using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;
using Microsoft.EntityFrameworkCore;

namespace DataAccess;

public class MusicSourceRepository : BaseRepository<MusicSource, MusicSourceEntity, IMapper<MusicSource, MusicSourceEntity>>, IMusicSourceRepository
{
    public MusicSourceRepository(AppDbContext repositoryDbContext, IMapper<MusicSource, MusicSourceEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }

    public async Task<IReadOnlyList<MusicSource>> GetActiveAsync()
    {
        var entities = await GetQuery()
            .Where(e => e.IsActive)
            .OrderBy(e => e.SortOrder)
            .ToListAsync();

        return RepositoryMapper.Map(entities)!.ToList();
    }
}
