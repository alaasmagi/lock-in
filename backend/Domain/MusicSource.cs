using Base.Contracts.DTO;
using Base.Domain;

namespace Domain;

public class MusicSource : BaseEntityWithConcurrency
{
    public const int TitleMaxLength = 100;
    public const int StreamUrlMaxLength = 500;

    private string _title = string.Empty;
    private string _streamUrl = string.Empty;

    public string Title
    {
        get => _title;
        set => _title = value?.Trim() ?? string.Empty;
    }

    public string StreamUrl
    {
        get => _streamUrl;
        set => _streamUrl = value?.Trim() ?? string.Empty;
    }

    public bool IsActive { get; set; }
    public int SortOrder { get; set; }

    public IMethodResponse<MusicSource> Validate()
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
        if (StreamUrl.Length > StreamUrlMaxLength)
        {
            errors.Add($"Stream URL must be at most {StreamUrlMaxLength} characters.");
        }
        if (!Uri.TryCreate(StreamUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
        {
            errors.Add("Stream URL must be an absolute https:// URL.");
        }

        return DomainValidation.Result(this, errors);
    }
}
