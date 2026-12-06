using Base.Contracts.DTO;
using Base.Domain;
using Base.DTO;

namespace Domain;

public class PlayerState : BaseEntityUserWithConcurrency
{
    public Guid? CurrentSourceId { get; set; }
    public bool IsPlaying { get; set; }
    public int Volume { get; set; } = 50;

    public const string InvalidTransitionCode = "INVALID_PLAYER_TRANSITION";

    public void SelectSource(Guid sourceId)
    {
        CurrentSourceId = sourceId;
    }

    public IMethodResponse<PlayerState> Play()
    {
        if (CurrentSourceId == null)
        {
            return MethodResponse<PlayerState>.Failure(new Error(InvalidTransitionCode, "Select a source before playing."));
        }

        IsPlaying = true;
        return MethodResponse<PlayerState>.Success(this);
    }

    public void Pause()
    {
        IsPlaying = false;
    }

    public void Stop()
    {
        CurrentSourceId = null;
        IsPlaying = false;
    }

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
