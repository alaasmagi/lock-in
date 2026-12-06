using Base.Contracts.Application;
using Base.Contracts.DTO;
using Domain;

namespace Contracts.Application;

public interface ITodoItemService : IBaseService<TodoItem>
{
    Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetOpenAsync(Guid userId);

    Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetDoneAsync(Guid userId);

    Task<IMethodResponse<TodoItem>> CompleteAsync(Guid id, Guid userId);

    Task<IMethodResponse<TodoItem>> ReopenAsync(Guid id, Guid userId);

    Task<IMethodResponse<IReadOnlyList<TodoItem>>> ReorderAsync(IReadOnlyList<Guid> ids, Guid userId);
}
