using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

/// <summary>
/// Global music sources. Deactivating or removing a source stops every player that uses it.
/// </summary>
public interface IMusicSourceService : IBaseService<MusicSource>
{
    Task<IMethodResponse<IReadOnlyList<MusicSource>>> GetActiveAsync();
}
