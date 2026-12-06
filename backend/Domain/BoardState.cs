namespace Domain;

/// <summary>
/// Everything a client needs on connect or reconnect, read in one call.
/// </summary>
public record BoardState(
    TimerSnapshot Timer,
    PlayerState Player,
    PomodoroSettings Settings,
    IReadOnlyList<TodoItem> OpenTodos,
    IReadOnlyList<MusicSource> Sources,
    DateTimeOffset ServerTime);
