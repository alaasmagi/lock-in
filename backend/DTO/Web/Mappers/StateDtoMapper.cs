using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

/// <summary>
/// Read-only mapping of the full board state, built from the per-part mappers.
/// </summary>
public class StateDtoMapper(
    IMapper<TimerDto, TimerSnapshot> timerMapper,
    IMapper<PlayerDto, PlayerState> playerMapper,
    IMapper<SettingsDto, PomodoroSettings> settingsMapper,
    IMapper<TodoDto, TodoItem> todoMapper,
    IMapper<MusicSourceDto, MusicSource> musicSourceMapper) : IMapper<StateDto, BoardState>
{
    public StateDto? Map(BoardState? entity)
    {
        return entity == null ? null : new StateDto
        {
            Timer = timerMapper.Map(entity.Timer)!,
            Player = playerMapper.Map(entity.Player)!,
            Settings = settingsMapper.Map(entity.Settings)!,
            Todos = todoMapper.Map(entity.OpenTodos)!.ToList(),
            Sources = musicSourceMapper.Map(entity.Sources)!.ToList(),
            ServerTime = entity.ServerTime,
        };
    }

    public IEnumerable<StateDto>? Map(IEnumerable<BoardState>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public BoardState? Map(StateDto? entity) => throw new NotSupportedException();

    public IEnumerable<BoardState>? Map(IEnumerable<StateDto>? entities) => throw new NotSupportedException();
}
