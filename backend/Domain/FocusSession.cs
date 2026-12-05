using Base.Contracts.DTO;
using Base.Domain;

namespace Domain;

public class FocusSession : BaseEntityUser
{
    public Guid? TodoItemId { get; set; }
    public TimerPhase Phase { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset EndedAt { get; set; }
    public FocusSessionOutcome Outcome { get; set; }

    public IMethodResponse<FocusSession> Validate()
    {
        var errors = new List<string>();
        if (EndedAt < StartedAt)
        {
            errors.Add("End time cannot be before start time.");
        }
        if (!DomainValidation.IsUtc(StartedAt) || !DomainValidation.IsUtc(EndedAt))
        {
            errors.Add("Times must be in UTC.");
        }

        return DomainValidation.Result(this, errors);
    }
}
