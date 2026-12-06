using Base.Contracts.DTO;
using Domain;

namespace DTO.Web.Mappers;

public class TodoDtoMapper : IMapper<TodoDto, TodoItem>
{
    public TodoDto? Map(TodoItem? entity)
    {
        return entity == null ? null : new TodoDto
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken,
            Title = entity.Title,
            Notes = entity.Notes,
            IsDone = entity.IsDone,
            CompletedAt = entity.CompletedAt,
            SortOrder = entity.SortOrder,
            EstimatedPomodoros = entity.EstimatedPomodoros,
        };
    }

    public IEnumerable<TodoDto>? Map(IEnumerable<TodoItem>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }

    // Only client-editable fields; ownership, state and order are set by the service.
    public TodoItem? Map(TodoDto? entity)
    {
        return entity == null ? null : new TodoItem
        {
            Id = entity.Id,
            ConcurrencyToken = entity.ConcurrencyToken ?? string.Empty,
            Title = entity.Title,
            Notes = entity.Notes,
            EstimatedPomodoros = entity.EstimatedPomodoros,
        };
    }

    public IEnumerable<TodoItem>? Map(IEnumerable<TodoDto>? entities)
    {
        return entities?.Select(entity => Map(entity)!);
    }
}
