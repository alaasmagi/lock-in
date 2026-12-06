using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface IMusicSourceRepository : IBaseRepository<MusicSource>
{
    Task<IReadOnlyList<MusicSource>> GetActiveAsync();
}
