using System.ComponentModel.DataAnnotations;
using Domain;

namespace DTO.Web;

public record TodoDto
{
    public Guid Id { get; init; }

    public string? ConcurrencyToken { get; init; }

    [Required]
    [StringLength(TodoItem.TitleMaxLength)]
    public string Title { get; init; } = default!;

    [StringLength(TodoItem.NotesMaxLength)]
    public string? Notes { get; init; }

    public bool IsDone { get; init; }

    public DateTimeOffset? CompletedAt { get; init; }

    public int SortOrder { get; init; }

    [Range(1, 20)]
    public int? EstimatedPomodoros { get; init; }
}
