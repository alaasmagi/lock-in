using Asp.Versioning;
using Base.Authorization;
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
[Route("api/v{version:apiVersion}/music-sources")]
[Produces("application/json")]
public class MusicSourcesController(
    IMusicSourceService musicSourceService,
    IMapper<MusicSourceDto, MusicSource> mapper) : ApiControllerBase
{
    public const string Module = "music-sources";

    [HttpGet]
    [RequirePermission(Module, AppActions.Read)]
    public async Task<ActionResult<IEnumerable<MusicSourceDto>>> GetActive()
    {
        var result = await musicSourceService.GetActiveAsync();
        return result.Successful ? Ok(mapper.Map(result.Value)!.ToList()) : ToProblem(result.Error);
    }
}
