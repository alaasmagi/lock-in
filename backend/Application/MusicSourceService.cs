using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using Domain;

namespace Application;

public class MusicSourceService(
    IMusicSourceRepository musicSourceRepository,
    IPlayerStateRepository playerStateRepository,
    IBaseUow uow,
    IBoardNotifier boardNotifier)
    : BaseService<MusicSource, IMusicSourceRepository>(uow, musicSourceRepository), IMusicSourceService
{
    public async Task<IMethodResponse<IReadOnlyList<MusicSource>>> GetActiveAsync()
    {
        return MethodResponse<IReadOnlyList<MusicSource>>.Success(await ServiceRepository.GetActiveAsync());
    }

    public override async Task<IMethodResponse<MusicSource>> CreateAsync(MusicSource entity, Guid actor = default)
    {
        var validation = entity.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var created = await base.CreateAsync(entity, actor);
        if (created.Successful)
        {
            await NotifyAsync([]);
        }

        return created;
    }

    public override async Task<IMethodResponse<MusicSource>> UpdateAsync(Guid id, MusicSource entity, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var validation = entity.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var staged = await ServiceRepository.UpdateAsync(id, entity, expectedConcurrencyToken, actor);
        if (!staged.Successful)
        {
            return staged;
        }

        IReadOnlyList<PlayerState> stoppedPlayers = [];
        if (!entity.IsActive)
        {
            var stopped = await StopPlayersAsync(id);
            if (!stopped.Successful)
            {
                return MethodResponse<MusicSource>.Failure(stopped.Error!);
            }

            stoppedPlayers = stopped.Value!;
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<MusicSource>.Failure(saved.Error!);
        }

        await NotifyAsync(stoppedPlayers);
        return staged;
    }

    public override async Task<IMethodResponse<bool>> RemoveAsync(Guid id, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var removed = await ServiceRepository.RemoveAsync(id, expectedConcurrencyToken, actor);
        if (!removed.Successful)
        {
            return removed;
        }

        var stopped = await StopPlayersAsync(id);
        if (!stopped.Successful)
        {
            return MethodResponse<bool>.Failure(stopped.Error!);
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        if (!saved.Successful)
        {
            return MethodResponse<bool>.Failure(saved.Error!);
        }

        await NotifyAsync(stopped.Value!);
        return removed;
    }

    private async Task<IMethodResponse<IReadOnlyList<PlayerState>>> StopPlayersAsync(Guid sourceId)
    {
        var stopped = new List<PlayerState>();
        foreach (var player in await playerStateRepository.GetBySourceAsync(sourceId))
        {
            player.Stop();
            var staged = await playerStateRepository.UpdateAsync(player.Id, player, player.ConcurrencyToken);
            if (!staged.Successful)
            {
                return MethodResponse<IReadOnlyList<PlayerState>>.Failure(staged.Error!);
            }

            stopped.Add(staged.Value!);
        }

        return MethodResponse<IReadOnlyList<PlayerState>>.Success(stopped);
    }

    private async Task NotifyAsync(IReadOnlyList<PlayerState> stoppedPlayers)
    {
        await boardNotifier.SourcesChangedAsync(await ServiceRepository.GetActiveAsync());
        foreach (var player in stoppedPlayers)
        {
            await boardNotifier.PlayerChangedAsync(player.UserId, player);
        }
    }
}
