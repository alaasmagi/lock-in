using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Domain;

namespace Application;

public class MusicSourceService(
    IMusicSourceRepository musicSourceRepository,
    IPlayerStateRepository playerStateRepository,
    IBaseUow uow)
    : BaseService<MusicSource, IMusicSourceRepository>(uow, musicSourceRepository), IMusicSourceService
{
    public async Task<IMethodResponse<IReadOnlyList<MusicSource>>> GetActiveAsync()
    {
        return MethodResponse<IReadOnlyList<MusicSource>>.Success(await ServiceRepository.GetActiveAsync());
    }

    public override async Task<IMethodResponse<MusicSource>> CreateAsync(MusicSource entity, Guid actor = default)
    {
        var validation = entity.Validate();
        return validation.Successful ? await base.CreateAsync(entity, actor) : validation;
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

        if (!entity.IsActive)
        {
            var stopped = await StopPlayersAsync(id);
            if (stopped != null)
            {
                return MethodResponse<MusicSource>.Failure(stopped);
            }
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful ? staged : MethodResponse<MusicSource>.Failure(saved.Error!);
    }

    public override async Task<IMethodResponse<bool>> RemoveAsync(Guid id, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var removed = await ServiceRepository.RemoveAsync(id, expectedConcurrencyToken, actor);
        if (!removed.Successful)
        {
            return removed;
        }

        var stopped = await StopPlayersAsync(id);
        if (stopped != null)
        {
            return MethodResponse<bool>.Failure(stopped);
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful ? removed : MethodResponse<bool>.Failure(saved.Error!);
    }

    private async Task<IError?> StopPlayersAsync(Guid sourceId)
    {
        foreach (var player in await playerStateRepository.GetBySourceAsync(sourceId))
        {
            player.Stop();
            var staged = await playerStateRepository.UpdateAsync(player.Id, player, player.ConcurrencyToken);
            if (!staged.Successful)
            {
                return staged.Error;
            }
        }

        return null;
    }
}
