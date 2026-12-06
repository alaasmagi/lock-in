using Base.Contracts.DTO;
using Contracts.External;
using Domain;
using DTO.Web;
using Microsoft.AspNetCore.SignalR;

namespace Web.API.Hubs;

public class BoardHubNotifier(
    IHubContext<BoardHub> hubContext,
    IMapper<TimerDto, TimerSnapshot> timerMapper,
    IMapper<PlayerDto, PlayerState> playerMapper,
    IMapper<TodoDto, TodoItem> todoMapper,
    IMapper<SettingsDto, PomodoroSettings> settingsMapper,
    IMapper<MusicSourceDto, MusicSource> musicSourceMapper) : IBoardNotifier
{
    public const string TimerChanged = "TimerChanged";
    public const string PlayerChanged = "PlayerChanged";
    public const string TodosChanged = "TodosChanged";
    public const string SettingsChanged = "SettingsChanged";
    public const string SourcesChanged = "SourcesChanged";

    public Task TimerChangedAsync(Guid userId, TimerSnapshot timer) =>
        ToUser(userId).SendAsync(TimerChanged, timerMapper.Map(timer));

    public Task PlayerChangedAsync(Guid userId, PlayerState player) =>
        ToUser(userId).SendAsync(PlayerChanged, playerMapper.Map(player));

    public Task TodosChangedAsync(Guid userId, IReadOnlyList<TodoItem> openTodos) =>
        ToUser(userId).SendAsync(TodosChanged, todoMapper.Map(openTodos)!.ToList());

    public Task SettingsChangedAsync(Guid userId, PomodoroSettings settings) =>
        ToUser(userId).SendAsync(SettingsChanged, settingsMapper.Map(settings));

    public Task SourcesChangedAsync(IReadOnlyList<MusicSource> activeSources) =>
        hubContext.Clients.All.SendAsync(SourcesChanged, musicSourceMapper.Map(activeSources)!.ToList());

    private IClientProxy ToUser(Guid userId) => hubContext.Clients.Group(BoardHub.UserGroup(userId));
}
