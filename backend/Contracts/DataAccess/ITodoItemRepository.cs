using Base.Contracts.DataAccess;
using Domain;

namespace Contracts.DataAccess;

public interface ITodoItemRepository : IBaseRepository<TodoItem>
{
}
