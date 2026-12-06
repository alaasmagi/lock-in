using System.ComponentModel.DataAnnotations;

namespace DTO.Web;

public record SettingsDto
{
    public string? ConcurrencyToken { get; init; }

    [Range(1, 120)]
    public int FocusMinutes { get; init; }

    [Range(1, 60)]
    public int ShortBreakMinutes { get; init; }

    [Range(1, 60)]
    public int LongBreakMinutes { get; init; }

    [Range(2, 10)]
    public int LongBreakEvery { get; init; }

    public bool AutoStartBreaks { get; init; }

    public bool AutoStartFocus { get; init; }
}
