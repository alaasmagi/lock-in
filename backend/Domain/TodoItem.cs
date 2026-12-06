using Base.Contracts.DTO;
using Base.Domain;

namespace Domain;

public class TodoItem : BaseEntityUserWithConcurrency
{
    public const int TitleMaxLength = 200;
    public const int NotesMaxLength = 2000;

    private string _title = string.Empty;

    public string Title
    {
        get => _title;
        set => _title = value?.Trim() ?? string.Empty;
    }

    public string? Notes { get; set; }
    public bool IsDone { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public int SortOrder { get; set; }
    public int? EstimatedPomodoros { get; set; }

    public void Complete(DateTimeOffset now)
    {
        if (IsDone)
        {
            return;
        }

        IsDone = true;
        CompletedAt = now;
    }

    public void Reopen(int sortOrder)
    {
        if (!IsDone)
        {
            return;
        }

        IsDone = false;
        CompletedAt = null;
        SortOrder = sortOrder;
    }

    public IMethodResponse<TodoItem> Validate()
    {
        var errors = new List<string>();
        if (Title.Length == 0)
        {
            errors.Add("Title is required.");
        }
        if (Title.Length > TitleMaxLength)
        {
            errors.Add($"Title must be at most {TitleMaxLength} characters.");
        }
        if (Notes?.Length > NotesMaxLength)
        {
            errors.Add($"Notes must be at most {NotesMaxLength} characters.");
        }
        if (EstimatedPomodoros is < 1 or > 20)
        {
            errors.Add("Estimated pomodoros must be between 1 and 20.");
        }
        if (IsDone != (CompletedAt != null))
        {
            errors.Add("Completed time is set only for a done task.");
        }
        if (!DomainValidation.IsUtc(CompletedAt))
        {
            errors.Add("Completed time must be in UTC.");
        }

        return DomainValidation.Result(this, errors);
    }
}
