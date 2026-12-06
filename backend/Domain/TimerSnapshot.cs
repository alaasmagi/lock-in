namespace Domain;

public record TimerSnapshot(TimerState Timer, PomodoroSettings Settings, DateTimeOffset ServerTime);
