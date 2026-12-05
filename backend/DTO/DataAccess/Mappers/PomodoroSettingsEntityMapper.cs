using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class PomodoroSettingsEntityMapper : IMapper<PomodoroSettings, PomodoroSettingsEntity>
{
    public PomodoroSettings? Map(PomodoroSettingsEntity? entity)
    {
        return entity == null ? null : new PomodoroSettings
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            FocusMinutes = entity.FocusMinutes,
            ShortBreakMinutes = entity.ShortBreakMinutes,
            LongBreakMinutes = entity.LongBreakMinutes,
            LongBreakEvery = entity.LongBreakEvery,
            AutoStartBreaks = entity.AutoStartBreaks,
            AutoStartFocus = entity.AutoStartFocus,
        };
    }

    public IEnumerable<PomodoroSettings>? Map(IEnumerable<PomodoroSettingsEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public PomodoroSettingsEntity? Map(PomodoroSettings? entity)
    {
        return entity == null ? null : new PomodoroSettingsEntity
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            FocusMinutes = entity.FocusMinutes,
            ShortBreakMinutes = entity.ShortBreakMinutes,
            LongBreakMinutes = entity.LongBreakMinutes,
            LongBreakEvery = entity.LongBreakEvery,
            AutoStartBreaks = entity.AutoStartBreaks,
            AutoStartFocus = entity.AutoStartFocus,
        };
    }

    public IEnumerable<PomodoroSettingsEntity>? Map(IEnumerable<PomodoroSettings>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
