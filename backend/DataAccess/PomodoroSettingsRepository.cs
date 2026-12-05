using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class PomodoroSettingsRepository : BaseRepository<PomodoroSettings, PomodoroSettingsEntity, IMapper<PomodoroSettings, PomodoroSettingsEntity>>, IPomodoroSettingsRepository
{
    public PomodoroSettingsRepository(AppDbContext repositoryDbContext, IMapper<PomodoroSettings, PomodoroSettingsEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
