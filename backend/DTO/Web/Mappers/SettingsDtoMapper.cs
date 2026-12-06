using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

public class SettingsDtoMapper : IMapper<SettingsDto, PomodoroSettings>
{
    public SettingsDto? Map(PomodoroSettings? entity)
    {
        return entity == null ? null : new SettingsDto
        {
            ConcurrencyToken = entity.ConcurrencyToken,
            FocusMinutes = entity.FocusMinutes,
            ShortBreakMinutes = entity.ShortBreakMinutes,
            LongBreakMinutes = entity.LongBreakMinutes,
            LongBreakEvery = entity.LongBreakEvery,
            AutoStartBreaks = entity.AutoStartBreaks,
            AutoStartFocus = entity.AutoStartFocus,
        };
    }

    public IEnumerable<SettingsDto>? Map(IEnumerable<PomodoroSettings>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public PomodoroSettings? Map(SettingsDto? entity)
    {
        return entity == null ? null : new PomodoroSettings
        {
            ConcurrencyToken = entity.ConcurrencyToken ?? string.Empty,
            FocusMinutes = entity.FocusMinutes,
            ShortBreakMinutes = entity.ShortBreakMinutes,
            LongBreakMinutes = entity.LongBreakMinutes,
            LongBreakEvery = entity.LongBreakEvery,
            AutoStartBreaks = entity.AutoStartBreaks,
            AutoStartFocus = entity.AutoStartFocus,
        };
    }

    public IEnumerable<PomodoroSettings>? Map(IEnumerable<SettingsDto>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
