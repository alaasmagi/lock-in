using Base.Contracts.DTO;
using Base.DTO;

namespace Domain;

/// <summary>
/// Builds the result of a domain entity's validation rules.
/// </summary>
public static class DomainValidation
{
    public const string ValidationFailedCode = "VALIDATION_FAILED";
    public const string InvalidReferenceCode = "INVALID_REFERENCE";

    public static IMethodResponse<T> Result<T>(T entity, IReadOnlyCollection<string> errors)
    {
        return errors.Count == 0
            ? MethodResponse<T>.Success(entity)
            : MethodResponse<T>.Failure(new Error(ValidationFailedCode, string.Join(" ", errors)));
    }

    public static bool IsUtc(DateTimeOffset? value)
    {
        return value == null || value.Value.Offset == TimeSpan.Zero;
    }
}
