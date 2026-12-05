using Base.Domain;
using Domain;

namespace DTO.DataAccess;

public class FocusSessionEntity : BaseEntityUserWithMeta
{
    public Guid? TodoItemId { get; set; }
    public TimerPhase Phase { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset EndedAt { get; set; }
    public FocusSessionOutcome Outcome { get; set; }
}
