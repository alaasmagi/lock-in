using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Domain;

namespace Application;

public class BoardStateService(
    ITimerService timerService,
    IPlayerStateService playerStateService,
    ITodoItemService todoItemService,
    IMusicSourceService musicSourceService,
    TimeProvider timeProvider) : IBoardStateService
{
    public async Task<IMethodResponse<BoardState>> GetAsync(Guid userId)
    {
        var timer = await timerService.GetForUserAsync(userId);
        if (!timer.Successful)
        {
            return MethodResponse<BoardState>.Failure(timer.Error!);
        }

        var player = await playerStateService.GetForUserAsync(userId);
        if (!player.Successful)
        {
            return MethodResponse<BoardState>.Failure(player.Error!);
        }

        var todos = await todoItemService.GetOpenAsync(userId);
        var sources = await musicSourceService.GetActiveAsync();

        return MethodResponse<BoardState>.Success(new BoardState(
            timer.Value!,
            player.Value!,
            timer.Value!.Settings,
            todos.Value!,
            sources.Value!,
            timeProvider.GetUtcNow()));
    }
}
