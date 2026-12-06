namespace DTO.Web;

public record PlayerDto
{
    public Guid? CurrentSourceId { get; init; }

    public bool IsPlaying { get; init; }

    public int Volume { get; init; }

    public string ConcurrencyToken { get; init; } = default!;
}
