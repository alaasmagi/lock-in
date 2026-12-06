using Base.Contracts.DTO;
using Base.DTO;
using Domain;
using Microsoft.AspNetCore.Mvc;

namespace Web.API.Controllers;

/// <summary>
/// Shared If-Match handling and error-to-status mapping for the LockIn API controllers.
/// </summary>
public abstract class ApiControllerBase : ControllerBase
{
    protected string? IfMatch
    {
        get
        {
            var value = Request.Headers.IfMatch.FirstOrDefault()?.Trim();
            if (value?.StartsWith("W/", StringComparison.Ordinal) == true)
            {
                value = value[2..];
            }

            return value?.Trim('"');
        }
    }

    protected ObjectResult ToProblem(IError? error)
    {
        var statusCode = error?.Code switch
        {
            ErrorDefaults.Codes.NotFound => StatusCodes.Status404NotFound,
            ErrorDefaults.Codes.Forbidden => StatusCodes.Status403Forbidden,
            ErrorDefaults.Codes.ConcurrencyConflict => StatusCodes.Status412PreconditionFailed,
            ErrorDefaults.Codes.ConcurrencyTokenRequired => StatusCodes.Status428PreconditionRequired,
            DomainValidation.ValidationFailedCode => StatusCodes.Status400BadRequest,
            DomainValidation.InvalidReferenceCode => StatusCodes.Status422UnprocessableEntity,
            TimerState.InvalidTransitionCode => StatusCodes.Status422UnprocessableEntity,
            PlayerState.InvalidTransitionCode => StatusCodes.Status422UnprocessableEntity,
            _ => StatusCodes.Status500InternalServerError
        };

        return Problem(
            statusCode: statusCode,
            title: error?.Code ?? "REQUEST_FAILED",
            detail: error?.Message ?? "The request failed.");
    }
}
