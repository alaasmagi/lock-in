using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class TodoItemRepository : BaseRepository<TodoItem, TodoItemEntity, IMapper<TodoItem, TodoItemEntity>>, ITodoItemRepository
{
    public TodoItemRepository(AppDbContext repositoryDbContext, IMapper<TodoItem, TodoItemEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
