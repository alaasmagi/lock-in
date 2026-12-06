using Base.Contracts.DTO;
using Base.Domain;
using Base.DTO;

namespace Domain;

/// <summary>
/// The user's pomodoro timer and its state machine; time comes from the given <see cref="TimeProvider"/>.
/// </summary>
public class TimerState : BaseEntityUserWithConcurrency
{
    public const string InvalidTransitionCode = "INVALID_TIMER_TRANSITION";

    public TimerPhase Phase { get; set; } = TimerPhase.Focus;
    public TimerStatus Status { get; set; } = TimerStatus.Idle;
    public DateTimeOffset? PhaseStartedAt { get; set; }
    public DateTimeOffset? EndsAt { get; set; }
    public long? RemainingMs { get; set; }
    public long? PhaseDurationMs { get; set; }
    public int CycleFocusCount { get; set; }
    public Guid? ActiveTodoId { get; set; }

    public IMethodResponse<TimerState> Start(PomodoroSettings settings, TimeProvider timeProvider)
    {
        if (Status != TimerStatus.Idle)
        {
            return InvalidTransition<TimerState>("start");
        }

        Run(settings, timeProvider.GetUtcNow());
        return MethodResponse<TimerState>.Success(this);
    }

    public IMethodResponse<TimerState> Pause(TimeProvider timeProvider)
    {
        var remaining = EndsAt - timeProvider.GetUtcNow();
        if (Status != TimerStatus.Running || remaining is not { } left || left <= TimeSpan.Zero)
        {
            return InvalidTransition<TimerState>("pause");
        }

        Status = TimerStatus.Paused;
        RemainingMs = (long)left.TotalMilliseconds;
        EndsAt = null;
        return MethodResponse<TimerState>.Success(this);
    }

    public IMethodResponse<TimerState> Resume(TimeProvider timeProvider)
    {
        if (Status != TimerStatus.Paused)
        {
            return InvalidTransition<TimerState>("resume");
        }

        Status = TimerStatus.Running;
        EndsAt = timeProvider.GetUtcNow().AddMilliseconds(RemainingMs!.Value);
        RemainingMs = null;
        return MethodResponse<TimerState>.Success(this);
    }

    public IMethodResponse<FocusSession?> Skip(PomodoroSettings settings, TimeProvider timeProvider)
    {
        var now = timeProvider.GetUtcNow();
        var session = PhaseStartedAt == null ? null : CreateSession(now, FocusSessionOutcome.Skipped);

        MoveToNextPhase(settings, now);
        return MethodResponse<FocusSession?>.Success(session);
    }

    public IMethodResponse<FocusSession> Expire(PomodoroSettings settings, TimeProvider timeProvider)
    {
        var now = timeProvider.GetUtcNow();
        if (Status != TimerStatus.Running || EndsAt > now)
        {
            return InvalidTransition<FocusSession>("expire");
        }

        var session = CreateSession(EndsAt!.Value, FocusSessionOutcome.Completed);

        // The next phase starts now, so phases missed during downtime are not replayed.
        MoveToNextPhase(settings, now);
        return MethodResponse<FocusSession>.Success(session);
    }

    public long GetDurationMs(PomodoroSettings settings)
    {
        return PhaseDurationMs ?? (long)settings.GetPhaseLength(Phase).TotalMilliseconds;
    }

    public void Reset()
    {
        Phase = TimerPhase.Focus;
        CycleFocusCount = 0;
        Idle();
    }

    public IMethodResponse<TimerState> Validate()
    {
        var errors = new List<string>();
        var started = PhaseStartedAt != null && PhaseDurationMs > 0;
        var valid = Status switch
        {
            TimerStatus.Running => started && EndsAt != null && RemainingMs == null,
            TimerStatus.Paused => started && EndsAt == null && RemainingMs > 0,
            _ => PhaseStartedAt == null && PhaseDurationMs == null && EndsAt == null && RemainingMs == null
        };
        if (!valid)
        {
            errors.Add($"The timer times do not match the {Status} status.");
        }
        if (CycleFocusCount < 0)
        {
            errors.Add("Cycle focus count cannot be negative.");
        }
        if (!DomainValidation.IsUtc(PhaseStartedAt) || !DomainValidation.IsUtc(EndsAt))
        {
            errors.Add("Times must be in UTC.");
        }

        return DomainValidation.Result(this, errors);
    }

    private void MoveToNextPhase(PomodoroSettings settings, DateTimeOffset now)
    {
        switch (Phase)
        {
            case TimerPhase.Focus:
                CycleFocusCount++;
                Phase = CycleFocusCount >= settings.LongBreakEvery ? TimerPhase.LongBreak : TimerPhase.ShortBreak;
                break;
            case TimerPhase.LongBreak:
                CycleFocusCount = 0;
                Phase = TimerPhase.Focus;
                break;
            default:
                Phase = TimerPhase.Focus;
                break;
        }

        if (settings.AutoStarts(Phase))
        {
            Run(settings, now);
        }
        else
        {
            Idle();
        }
    }

    private void Run(PomodoroSettings settings, DateTimeOffset now)
    {
        Status = TimerStatus.Running;
        PhaseStartedAt = now;
        var length = settings.GetPhaseLength(Phase);
        PhaseDurationMs = (long)length.TotalMilliseconds;
        EndsAt = now + length;
        RemainingMs = null;
    }

    private void Idle()
    {
        Status = TimerStatus.Idle;
        PhaseStartedAt = null;
        EndsAt = null;
        RemainingMs = null;
        PhaseDurationMs = null;
    }

    private FocusSession CreateSession(DateTimeOffset endedAt, FocusSessionOutcome outcome)
    {
        return new FocusSession
        {
            UserId = UserId,
            TodoItemId = ActiveTodoId,
            Phase = Phase,
            StartedAt = PhaseStartedAt!.Value,
            EndedAt = endedAt,
            Outcome = outcome
        };
    }

    private IMethodResponse<T> InvalidTransition<T>(string command)
    {
        return MethodResponse<T>.Failure(new Error(InvalidTransitionCode, $"Cannot {command} the timer while it is {Status}."));
    }
}
