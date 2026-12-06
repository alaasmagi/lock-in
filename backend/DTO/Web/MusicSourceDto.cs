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
    [Display(Name = "Stream URL")]
    public string StreamUrl { get; init; } = default!;

    public bool IsActive { get; init; }

    [Display(Name = "Sort order")]
    public int SortOrder { get; init; }
}
