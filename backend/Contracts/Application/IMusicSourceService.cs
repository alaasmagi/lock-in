using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

public interface IMusicSourceService : IBaseService<MusicSource>
{
    Task<IMethodResponse<IReadOnlyList<MusicSource>>> GetActiveAsync();
}
