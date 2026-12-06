using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

public class MusicSourceDtoMapper : IMapper<MusicSourceDto, MusicSource>
{
    public MusicSourceDto? Map(MusicSource? entity)
    {
        return entity == null ? null : new MusicSourceDto
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            Title = entity.Title,
            StreamUrl = entity.StreamUrl,
            IsActive = entity.IsActive,
            SortOrder = entity.SortOrder,
        };
    }

    public IEnumerable<MusicSourceDto>? Map(IEnumerable<MusicSource>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public MusicSource? Map(MusicSourceDto? entity)
    {
        return entity == null ? null : new MusicSource
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken ?? string.Empty,
            Title = entity.Title,
            StreamUrl = entity.StreamUrl,
            IsActive = entity.IsActive,
            SortOrder = entity.SortOrder,
        };
    }

    public IEnumerable<MusicSource>? Map(IEnumerable<MusicSourceDto>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
