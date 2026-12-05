using Base.Domain;
using Domain;

namespace DTO.DataAccess;

public class TimerStateEntity : BaseEntityUserWithMetaConcurrency
{
    public TimerPhase Phase { get; set; }
    public TimerStatus Status { get; set; }
    public DateTimeOffset? PhaseStartedAt { get; set; }
    public DateTimeOffset? EndsAt { get; set; }
    public long? RemainingMs { get; set; }
    public long? PhaseDurationMs { get; set; }
    public int CycleFocusCount { get; set; }
    public Guid? ActiveTodoId { get; set; }
}
