namespace DTO.Web;

public record TimerDto
{
    public string Phase { get; init; } = default!;

    public string Status { get; init; } = default!;

    public DateTimeOffset? EndsAt { get; init; }

    public long? RemainingMs { get; init; }

    public long DurationMs { get; init; }

    public int CycleFocusCount { get; init; }

    public int LongBreakEvery { get; init; }

    public Guid? ActiveTodoId { get; init; }

    public string ConcurrencyToken { get; init; } = default!;

    public DateTimeOffset ServerTime { get; init; }
}
