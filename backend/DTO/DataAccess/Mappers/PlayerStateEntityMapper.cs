using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class PlayerStateEntityMapper : IMapper<PlayerState, PlayerStateEntity>
{
    public PlayerState? Map(PlayerStateEntity? entity)
    {
        return entity == null ? null : new PlayerState
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            CurrentSourceId = entity.CurrentSourceId,
            IsPlaying = entity.IsPlaying,
            Volume = entity.Volume,
        };
    }

    public IEnumerable<PlayerState>? Map(IEnumerable<PlayerStateEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public PlayerStateEntity? Map(PlayerState? entity)
    {
        return entity == null ? null : new PlayerStateEntity
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            CurrentSourceId = entity.CurrentSourceId,
            IsPlaying = entity.IsPlaying,
            Volume = entity.Volume,
        };
    }

    public IEnumerable<PlayerStateEntity>? Map(IEnumerable<PlayerState>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
