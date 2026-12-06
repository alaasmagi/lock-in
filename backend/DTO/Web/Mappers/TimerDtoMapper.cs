using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

/// <summary>
/// Read-only mapping: the timer changes only through commands, never from a submitted DTO.
/// </summary>
public class TimerDtoMapper : IMapper<TimerDto, TimerSnapshot>
{
    public TimerDto? Map(TimerSnapshot? entity)
    {
        return entity == null ? null : new TimerDto
        {
            Phase = entity.Timer.Phase.ToString(),
            Status = entity.Timer.Status.ToString(),
            EndsAt = entity.Timer.EndsAt,
            RemainingMs = entity.Timer.RemainingMs,
            DurationMs = entity.Timer.GetDurationMs(entity.Settings),
            CycleFocusCount = entity.Timer.CycleFocusCount,
            LongBreakEvery = entity.Settings.LongBreakEvery,
            ActiveTodoId = entity.Timer.ActiveTodoId,
            ConcurrencyToken = entity.Timer.ConcurrencyToken,
            ServerTime = entity.ServerTime,
        };
    }

    public IEnumerable<TimerDto>? Map(IEnumerable<TimerSnapshot>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public TimerSnapshot? Map(TimerDto? entity) => throw new NotSupportedException();

    public IEnumerable<TimerSnapshot>? Map(IEnumerable<TimerDto>? entities) => throw new NotSupportedException();
}
