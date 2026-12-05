using System.ComponentModel.DataAnnotations;
using Base.Domain;
using Domain;

namespace DTO.DataAccess;

public class MusicSourceEntity : BaseEntityWithMetaConcurrency
{
    [Required]
    [MaxLength(MusicSource.TitleMaxLength)]
    public string Title { get; set; } = default!;

    [Required]
    [MaxLength(MusicSource.StreamUrlMaxLength)]
    public string StreamUrl { get; set; } = default!;

    public bool IsActive { get; set; }
    public int SortOrder { get; set; }
}
