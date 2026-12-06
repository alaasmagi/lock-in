using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

/// <summary>
/// Read-only mapping: the player changes only through commands, never from a submitted DTO.
/// </summary>
public class PlayerDtoMapper : IMapper<PlayerDto, PlayerState>
{
    public PlayerDto? Map(PlayerState? entity)
    {
        return entity == null ? null : new PlayerDto
        {
            CurrentSourceId = entity.CurrentSourceId,
            IsPlaying = entity.IsPlaying,
            Volume = entity.Volume,
            ConcurrencyToken = entity.ConcurrencyToken,
        };
    }

    public IEnumerable<PlayerDto>? Map(IEnumerable<PlayerState>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public PlayerState? Map(PlayerDto? entity) => throw new NotSupportedException();

    public IEnumerable<PlayerState>? Map(IEnumerable<PlayerDto>? entities) => throw new NotSupportedException();
}
