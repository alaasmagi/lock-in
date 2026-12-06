using Base.Contracts.DataAccess;
using Base.Contracts.Domain;
using Base.Contracts.DTO;
using Base.DTO;

namespace Application;

/// <summary>
/// Reads the user's one-per-user rows (settings, timer, player) and creates the default row on first use.
/// </summary>
internal static class UserRows
{
    public static async Task<T?> FindAsync<T>(IBaseRepository<T> repository, Guid userId)
        where T : class
    {
        var rows = await repository.GetAllAsync(userId);
        return rows.Value?.FirstOrDefault();
    }

    public static async Task<IMethodResponse<T>> GetOrCreateAsync<T>(IBaseRepository<T> repository, IBaseUow uow, Guid userId)
        where T : class, IBaseEntity<Guid>, new()
    {
        var existing = await FindAsync(repository, userId);
        if (existing != null)
        {
            return MethodResponse<T>.Success(existing);
        }

        var created = await repository.CreateAsync(new T(), userId);
        if (!created.Successful)
        {
            return created;
        }

        var saved = await uow.TrySaveChangesAsync();
        if (saved.Successful)
        {
            return created;
        }

        // A parallel first request created the row; the unique UserId index rejected this one.
        existing = await FindAsync(repository, userId);
        return existing != null ? MethodResponse<T>.Success(existing) : MethodResponse<T>.Failure(saved.Error!);
    }

    public static IError? CheckConcurrencyToken(string? expected, string current)
    {
        if (string.IsNullOrWhiteSpace(expected))
        {
            return new Error(ErrorDefaults.Codes.ConcurrencyTokenRequired, ErrorDefaults.Messages.ConcurrencyTokenRequired);
        }

        return expected == current
            ? null
            : new Error(ErrorDefaults.Codes.ConcurrencyConflict, ErrorDefaults.Messages.ConcurrencyConflict);
    }
}
