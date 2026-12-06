using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;
using Microsoft.EntityFrameworkCore;

namespace DataAccess;

public class TodoItemRepository : BaseRepository<TodoItem, TodoItemEntity, IMapper<TodoItem, TodoItemEntity>>, ITodoItemRepository
{
    public TodoItemRepository(AppDbContext repositoryDbContext, IMapper<TodoItem, TodoItemEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }

    public async Task<IReadOnlyList<TodoItem>> GetOpenAsync(Guid userId)
    {
        var entities = await GetQuery(userId)
            .Where(e => !e.IsDone)
            .OrderBy(e => e.SortOrder)
            .ToListAsync();

        return RepositoryMapper.Map(entities)!.ToList();
    }

    public async Task<IReadOnlyList<TodoItem>> GetDoneAsync(Guid userId, int count)
    {
        var entities = await GetQuery(userId)
            .Where(e => e.IsDone)
            .OrderByDescending(e => e.CompletedAt)
            .Take(count)
            .ToListAsync();

        return RepositoryMapper.Map(entities)!.ToList();
    }

    public async Task<int> GetNextSortOrderAsync(Guid userId)
    {
        var last = await GetQuery(userId)
            .Where(e => !e.IsDone)
            .MaxAsync(e => (int?)e.SortOrder);

        return last + 1 ?? 0;
    }
}
