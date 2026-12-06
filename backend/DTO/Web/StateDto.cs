namespace DTO.Web;

public record StateDto
{
    public TimerDto Timer { get; init; } = default!;

    public PlayerDto Player { get; init; } = default!;

    public SettingsDto Settings { get; init; } = default!;

    public List<TodoDto> Todos { get; init; } = [];

    public List<MusicSourceDto> Sources { get; init; } = [];

    public DateTimeOffset ServerTime { get; init; }
}
