using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class FocusSessionEntityMapper : IMapper<FocusSession, FocusSessionEntity>
{
    public FocusSession? Map(FocusSessionEntity? entity)
    {
        return entity == null ? null : new FocusSession
        {
            Id = entity.Id,
            UserId = entity.UserId,
            TodoItemId = entity.TodoItemId,
            Phase = entity.Phase,
            StartedAt = entity.StartedAt,
            EndedAt = entity.EndedAt,
            Outcome = entity.Outcome,
        };
    }

    public IEnumerable<FocusSession>? Map(IEnumerable<FocusSessionEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public FocusSessionEntity? Map(FocusSession? entity)
    {
        return entity == null ? null : new FocusSessionEntity
        {
            Id = entity.Id,
            UserId = entity.UserId,
            TodoItemId = entity.TodoItemId,
            Phase = entity.Phase,
            StartedAt = entity.StartedAt,
            EndedAt = entity.EndedAt,
            Outcome = entity.Outcome,
        };
    }

    public IEnumerable<FocusSessionEntity>? Map(IEnumerable<FocusSession>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
