using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class TimerStateEntityMapper : IMapper<TimerState, TimerStateEntity>
{
    public TimerState? Map(TimerStateEntity? entity)
    {
        return entity == null ? null : new TimerState
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            Phase = entity.Phase,
            Status = entity.Status,
            PhaseStartedAt = entity.PhaseStartedAt,
            EndsAt = entity.EndsAt,
            RemainingMs = entity.RemainingMs,
            PhaseDurationMs = entity.PhaseDurationMs,
            CycleFocusCount = entity.CycleFocusCount,
            ActiveTodoId = entity.ActiveTodoId,
        };
    }

    public IEnumerable<TimerState>? Map(IEnumerable<TimerStateEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public TimerStateEntity? Map(TimerState? entity)
    {
        return entity == null ? null : new TimerStateEntity
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            Phase = entity.Phase,
            Status = entity.Status,
            PhaseStartedAt = entity.PhaseStartedAt,
            EndsAt = entity.EndsAt,
            RemainingMs = entity.RemainingMs,
            PhaseDurationMs = entity.PhaseDurationMs,
            CycleFocusCount = entity.CycleFocusCount,
            ActiveTodoId = entity.ActiveTodoId,
        };
    }

    public IEnumerable<TimerStateEntity>? Map(IEnumerable<TimerState>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
