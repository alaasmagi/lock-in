using System.ComponentModel.DataAnnotations;

namespace DTO.Web;

public record TodoOrderDto
{
    [Required]
    public List<Guid> Ids { get; init; } = [];
}
