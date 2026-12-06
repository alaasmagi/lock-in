using System.ComponentModel.DataAnnotations;

namespace DTO.Web;

public record PlayerVolumeDto
{
    [Required]
    [Range(0, 100)]
    public int? Volume { get; init; }
}
