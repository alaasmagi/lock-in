using Base.Contracts.DTO;
using Domain;

namespace DTO.DataAccess.Mappers;

public class TodoItemEntityMapper : IMapper<TodoItem, TodoItemEntity>
{
    public TodoItem? Map(TodoItemEntity? entity)
    {
        return entity == null ? null : new TodoItem
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            Title = entity.Title,
            Notes = entity.Notes,
            IsDone = entity.IsDone,
            CompletedAt = entity.CompletedAt,
            SortOrder = entity.SortOrder,
            EstimatedPomodoros = entity.EstimatedPomodoros,
        };
    }

    public IEnumerable<TodoItem>? Map(IEnumerable<TodoItemEntity>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    public TodoItemEntity? Map(TodoItem? entity)
    {
        return entity == null ? null : new TodoItemEntity
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            UserId = entity.UserId,
            Title = entity.Title,
            Notes = entity.Notes,
            IsDone = entity.IsDone,
            CompletedAt = entity.CompletedAt,
            SortOrder = entity.SortOrder,
            EstimatedPomodoros = entity.EstimatedPomodoros,
        };
    }

    public IEnumerable<TodoItemEntity>? Map(IEnumerable<TodoItem>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
