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
[Route("api/v{version:apiVersion}/settings")]
[Produces("application/json")]
public class SettingsController(
    IPomodoroSettingsService pomodoroSettingsService,
    IMapper<SettingsDto, PomodoroSettings> mapper,
    ICurrentUser currentUser) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<SettingsDto>> Get()
    {
        var result = await pomodoroSettingsService.GetForUserAsync(currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }

    [HttpPut]
    public async Task<ActionResult<SettingsDto>> Update(SettingsDto dto)
    {
        var result = await pomodoroSettingsService.UpdateForUserAsync(mapper.Map(dto)!, IfMatch, currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }
}
