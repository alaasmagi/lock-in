using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

public interface IBoardStateService
{
    Task<IMethodResponse<BoardState>> GetAsync(Guid userId);
}
