using Base.Application;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Contracts.DataAccess;
using Domain;

namespace Application;

public class TodoItemService(
    ITodoItemRepository todoItemRepository,
    ITimerStateRepository timerStateRepository,
    IBaseUow uow,
    TimeProvider timeProvider)
    : BaseService<TodoItem, ITodoItemRepository>(uow, todoItemRepository), ITodoItemService
{
    private const int DoneListLimit = 50;

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetOpenAsync(Guid userId)
    {
        return MethodResponse<IReadOnlyList<TodoItem>>.Success(await ServiceRepository.GetOpenAsync(userId));
    }

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> GetDoneAsync(Guid userId)
    {
        return MethodResponse<IReadOnlyList<TodoItem>>.Success(await ServiceRepository.GetDoneAsync(userId, DoneListLimit));
    }

    public override async Task<IMethodResponse<TodoItem>> CreateAsync(TodoItem entity, Guid actor = default)
    {
        entity.IsDone = false;
        entity.CompletedAt = null;
        entity.SortOrder = await ServiceRepository.GetNextSortOrderAsync(actor);

        var validation = entity.Validate();
        return validation.Successful ? await base.CreateAsync(entity, actor) : validation;
    }

    public override async Task<IMethodResponse<TodoItem>> UpdateAsync(Guid id, TodoItem entity, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, actor);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        // BaseRepository would fall back to the token of the loaded row, which always matches.
        var tokenError = UserRows.CheckConcurrencyToken(expectedConcurrencyToken, todo.ConcurrencyToken);
        if (tokenError != null)
        {
            return MethodResponse<TodoItem>.Failure(tokenError);
        }

        todo.Title = entity.Title;
        todo.Notes = entity.Notes;
        todo.EstimatedPomodoros = entity.EstimatedPomodoros;

        var validation = todo.Validate();
        return validation.Successful ? await base.UpdateAsync(id, todo, expectedConcurrencyToken, actor) : validation;
    }

    public override async Task<IMethodResponse<bool>> RemoveAsync(Guid id, string? expectedConcurrencyToken = null, Guid actor = default)
    {
        var removed = await ServiceRepository.RemoveAsync(id, expectedConcurrencyToken, actor);
        if (!removed.Successful)
        {
            return removed;
        }

        var cleared = await ClearActiveTodoAsync(id, actor);
        if (cleared != null)
        {
            return MethodResponse<bool>.Failure(cleared);
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful ? removed : MethodResponse<bool>.Failure(saved.Error!);
    }

    public async Task<IMethodResponse<TodoItem>> CompleteAsync(Guid id, Guid userId)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, userId);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        todo.Complete(timeProvider.GetUtcNow());

        var cleared = await ClearActiveTodoAsync(id, userId);
        return cleared != null ? MethodResponse<TodoItem>.Failure(cleared) : await SaveAsync(todo, userId);
    }

    public async Task<IMethodResponse<TodoItem>> ReopenAsync(Guid id, Guid userId)
    {
        var existing = await ServiceRepository.GetByIdAsync(id, userId);
        if (!existing.Successful)
        {
            return existing;
        }

        var todo = existing.Value!;
        if (todo.IsDone)
        {
            todo.Reopen(await ServiceRepository.GetNextSortOrderAsync(userId));
        }

        return await SaveAsync(todo, userId);
    }

    public async Task<IMethodResponse<IReadOnlyList<TodoItem>>> ReorderAsync(IReadOnlyList<Guid> ids, Guid userId)
    {
        var open = await ServiceRepository.GetOpenAsync(userId);
        if (ids.Count != open.Count || !ids.ToHashSet().SetEquals(open.Select(todo => todo.Id)))
        {
            return MethodResponse<IReadOnlyList<TodoItem>>.Failure(new Error(
                DomainValidation.InvalidReferenceCode,
                "The order must list every open task exactly once."));
        }

        var byId = open.ToDictionary(todo => todo.Id);
        for (var index = 0; index < ids.Count; index++)
        {
            var todo = byId[ids[index]];
            if (todo.SortOrder == index)
            {
                continue;
            }

            todo.SortOrder = index;
            var staged = await ServiceRepository.UpdateAsync(todo.Id, todo, todo.ConcurrencyToken, userId);
            if (!staged.Successful)
            {
                return MethodResponse<IReadOnlyList<TodoItem>>.Failure(staged.Error!);
            }
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful
            ? await GetOpenAsync(userId)
            : MethodResponse<IReadOnlyList<TodoItem>>.Failure(saved.Error!);
    }

    private async Task<IMethodResponse<TodoItem>> SaveAsync(TodoItem todo, Guid userId)
    {
        var validation = todo.Validate();
        if (!validation.Successful)
        {
            return validation;
        }

        var staged = await ServiceRepository.UpdateAsync(todo.Id, todo, todo.ConcurrencyToken, userId);
        if (!staged.Successful)
        {
            return staged;
        }

        var saved = await ServiceUow.TrySaveChangesAsync();
        return saved.Successful ? staged : MethodResponse<TodoItem>.Failure(saved.Error!);
    }

    private async Task<IError?> ClearActiveTodoAsync(Guid todoId, Guid userId)
    {
        var timer = await UserRows.FindAsync(timerStateRepository, userId);
        if (timer?.ActiveTodoId != todoId)
        {
            return null;
        }

        timer.ActiveTodoId = null;
        var staged = await timerStateRepository.UpdateAsync(timer.Id, timer, timer.ConcurrencyToken, userId);
        return staged.Error;
    }
}
