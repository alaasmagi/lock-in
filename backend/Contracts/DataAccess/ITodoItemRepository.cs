using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface ITodoItemRepository : IBaseRepository<TodoItem>, IBaseRepositoryUserData
{
    Task<IReadOnlyList<TodoItem>> GetOpenAsync(Guid userId);

    Task<IReadOnlyList<TodoItem>> GetDoneAsync(Guid userId, int count);

    Task<int> GetNextSortOrderAsync(Guid userId);
}
