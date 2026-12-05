using Base.Domain;

namespace DTO.DataAccess;

public class PlayerStateEntity : BaseEntityUserWithMetaConcurrency
{
    public Guid? CurrentSourceId { get; set; }
    public bool IsPlaying { get; set; }
    public int Volume { get; set; }
}
