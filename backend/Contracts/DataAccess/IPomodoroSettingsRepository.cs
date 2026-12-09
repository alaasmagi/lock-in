using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface IPomodoroSettingsRepository : IBaseRepository<PomodoroSettings>, IBaseRepositoryUserData
{
}
