using System.ComponentModel.DataAnnotations;
using Domain;

namespace DTO.Web;

public record MusicSourceDto
{
    public Guid Id { get; init; }

    public string? ConcurrencyToken { get; init; }

    [Required]
    [StringLength(MusicSource.TitleMaxLength)]
    public string Title { get; init; } = default!;

    [Required]
    [StringLength(MusicSource.StreamUrlMaxLength)]
    public string StreamUrl { get; init; } = default!;

    public bool IsActive { get; init; }

    public int SortOrder { get; init; }
}
