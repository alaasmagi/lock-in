using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class MusicSourceEntityMapper : IMapper<MusicSource, MusicSourceEntity>
{
    public MusicSource? Map(MusicSourceEntity? entity)
    {
        return entity == null ? null : new MusicSource
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            Title = entity.Title,
            StreamUrl = entity.StreamUrl,
            IsActive = entity.IsActive,
            SortOrder = entity.SortOrder,
        };
    }

    public IEnumerable<MusicSource>? Map(IEnumerable<MusicSourceEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public MusicSourceEntity? Map(MusicSource? entity)
    {
        return entity == null ? null : new MusicSourceEntity
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            Title = entity.Title,
            StreamUrl = entity.StreamUrl,
            IsActive = entity.IsActive,
            SortOrder = entity.SortOrder,
        };
    }

    public IEnumerable<MusicSourceEntity>? Map(IEnumerable<MusicSource>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
