using Domain;

namespace Contracts.External;

public interface IBoardNotifier
{
    Task TimerChangedAsync(Guid userId, TimerSnapshot timer);

    Task PlayerChangedAsync(Guid userId, PlayerState player);

    Task TodosChangedAsync(Guid userId, IReadOnlyList<TodoItem> openTodos);

    Task SettingsChangedAsync(Guid userId, PomodoroSettings settings);

    Task SourcesChangedAsync(IReadOnlyList<MusicSource> activeSources);
}
