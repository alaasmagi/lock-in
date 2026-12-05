using Base.Contracts.DTO;
using Base.Domain;

namespace Domain;

public class PomodoroSettings : BaseEntityUserWithConcurrency
{
    public int FocusMinutes { get; set; } = 25;
    public int ShortBreakMinutes { get; set; } = 5;
    public int LongBreakMinutes { get; set; } = 15;
    public int LongBreakEvery { get; set; } = 4;
    public bool AutoStartBreaks { get; set; } = true;
    public bool AutoStartFocus { get; set; }

    public TimeSpan GetPhaseLength(TimerPhase phase)
    {
        return TimeSpan.FromMinutes(phase switch
        {
            TimerPhase.ShortBreak => ShortBreakMinutes,
            TimerPhase.LongBreak => LongBreakMinutes,
            _ => FocusMinutes
        });
    }

    public bool AutoStarts(TimerPhase phase)
    {
        return phase == TimerPhase.Focus ? AutoStartFocus : AutoStartBreaks;
    }

    public IMethodResponse<PomodoroSettings> Validate()
    {
        var errors = new List<string>();
        if (FocusMinutes is < 1 or > 120)
        {
            errors.Add("Focus length must be between 1 and 120 minutes.");
        }
        if (ShortBreakMinutes is < 1 or > 60)
        {
            errors.Add("Short break length must be between 1 and 60 minutes.");
        }
        if (LongBreakMinutes is < 1 or > 60)
        {
            errors.Add("Long break length must be between 1 and 60 minutes.");
        }
        if (LongBreakEvery is < 2 or > 10)
        {
            errors.Add("Long break interval must be between 2 and 10 focus phases.");
        }

        return DomainValidation.Result(this, errors);
    }
}
