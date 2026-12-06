using Asp.Versioning;
using Base.Contracts.Authorization;
using Base.Contracts.DTO;
using Contracts.Application;
using Domain;
using DTO.Web;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Web.Configuration;

namespace Web.API.Controllers;

[ApiController]
[ApiVersion(1.0)]
[Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
[EnableRateLimiting(RateLimitPolicies.Api)]
[Route("api/v{version:apiVersion}/state")]
[Produces("application/json")]
public class StateController(
    IBoardStateService boardStateService,
    IMapper<StateDto, BoardState> mapper,
    ICurrentUser currentUser) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<StateDto>> Get()
    {
        var result = await boardStateService.GetAsync(currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }
}
