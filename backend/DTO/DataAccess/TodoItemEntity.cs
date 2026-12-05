using System.ComponentModel.DataAnnotations;
using Base.Domain;
using Domain;

namespace DTO.DataAccess;

public class TodoItemEntity : BaseEntityUserWithMetaConcurrency
{
    [Required]
    [MaxLength(TodoItem.TitleMaxLength)]
    public string Title { get; set; } = default!;

    [MaxLength(TodoItem.NotesMaxLength)]
    public string? Notes { get; set; }

    public bool IsDone { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public int SortOrder { get; set; }
    public int? EstimatedPomodoros { get; set; }
}
