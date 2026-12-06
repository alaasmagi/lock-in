namespace Domain;

/// <summary>
/// The timer together with the settings and server time needed to render it.
/// </summary>
public record TimerSnapshot(TimerState Timer, PomodoroSettings Settings, DateTimeOffset ServerTime);
