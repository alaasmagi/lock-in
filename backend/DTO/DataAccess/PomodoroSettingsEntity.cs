using Base.Domain;

namespace DTO.DataAccess;

public class PomodoroSettingsEntity : BaseEntityUserWithMetaConcurrency
{
    public int FocusMinutes { get; set; }
    public int ShortBreakMinutes { get; set; }
    public int LongBreakMinutes { get; set; }
    public int LongBreakEvery { get; set; }
    public bool AutoStartBreaks { get; set; }
    public bool AutoStartFocus { get; set; }
}
