namespace Domain;

public record BoardState(
    TimerSnapshot Timer,
    PlayerState Player,
    PomodoroSettings Settings,
    IReadOnlyList<TodoItem> OpenTodos,
    IReadOnlyList<MusicSource> Sources,
    DateTimeOffset ServerTime);
