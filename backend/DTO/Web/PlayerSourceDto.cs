using System.ComponentModel.DataAnnotations;

namespace DTO.Web;

public record PlayerSourceDto
{
    [Required]
    public Guid? SourceId { get; init; }
}
