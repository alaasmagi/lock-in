using Base.Contracts.DTO;
using Base.Domain;

namespace Domain;

public class PlayerState : BaseEntityUserWithConcurrency
{
    public Guid? CurrentSourceId { get; set; }
    public bool IsPlaying { get; set; }
    public int Volume { get; set; } = 50;

    public IMethodResponse<PlayerState> Validate()
    {
        var errors = new List<string>();
        if (Volume is < 0 or > 100)
        {
            errors.Add("Volume must be between 0 and 100.");
        }
        if (IsPlaying && CurrentSourceId == null)
        {
            errors.Add("The player cannot play without a selected source.");
        }

        return DomainValidation.Result(this, errors);
    }
}
