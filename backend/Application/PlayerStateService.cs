using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using Domain;

namespace Application;

public class PlayerStateService(
    IPlayerStateRepository playerStateRepository,
    IMusicSourceRepository musicSourceRepository,
    IBaseUow uow,
    IBoardNotifier boardNotifier)
    : BaseService<PlayerState, IPlayerStateRepository>(uow, playerStateRepository), IPlayerStateService
{
    public Task<IMethodResponse<PlayerState>> GetForUserAsync(Guid userId)
    {
        return UserRows.GetOrCreateAsync(ServiceRepository, ServiceUow, userId);
    }

    public Task<IMethodResponse<PlayerState>> SelectSourceAsync(Guid userId, Guid sourceId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, async player =>
        {
            var source = await musicSourceRepository.GetByIdAsync(sourceId);
            if (!source.Successful || !source.Value!.IsActive)
            {
                return MethodResponse<PlayerState>.Failure(new Error(
                    DomainValidation.InvalidReferenceCode,
                    "The source must be an active music source."));
            }

            player.SelectSource(sourceId);
            return MethodResponse<PlayerState>.Success(player);
        });
    }

    public Task<IMethodResponse<PlayerState>> PlayAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, player => Task.FromResult(player.Play()));
    }

    public Task<IMethodResponse<PlayerState>> PauseAsync(Guid userId, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, player =>
        {
            player.Pause();
            return Task.FromResult<IMethodResponse<PlayerState>>(MethodResponse<PlayerState>.Success(player));
        });
    }

    public Task<IMethodResponse<PlayerState>> SetVolumeAsync(Guid userId, int volume, string? expectedConcurrencyToken)
    {
        return ApplyAsync(userId, expectedConcurrencyToken, player =>
        {
            player.Volume = volume;
            return Task.FromResult(player.Validate());
        });
    }

    private async Task<IMethodResponse<PlayerState>> ApplyAsync(
        Guid userId,
        string? expectedConcurrencyToken,
        Func<PlayerState, Task<IMethodResponse<PlayerState>>> command)
    {
        var current = await GetForUserAsync(userId);
        if (!current.Successful)
        {
            return current;
        }

        var player = current.Value!;
        var tokenError = UserRows.CheckConcurrencyToken(expectedConcurrencyToken, player.ConcurrencyToken);
        if (tokenError != null)
        {
            return MethodResponse<PlayerState>.Failure(tokenError);
        }

        var result = await command(player);
        if (!result.Successful)
        {
            return result;
        }

        var staged = await ServiceRepository.UpdateAsync(player.Id, player, expectedConcurrencyToken, userId);
        if (!staged.Successful)
        {
            return staged;
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<PlayerState>.Failure(saved.Error!);
        }

        await boardNotifier.PlayerChangedAsync(userId, staged.Value!);
        return staged;
    }
}
