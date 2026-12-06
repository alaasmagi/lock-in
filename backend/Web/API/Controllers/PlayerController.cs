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
[Route("api/v{version:apiVersion}/player")]
[Produces("application/json")]
public class PlayerController(
    IPlayerStateService playerStateService,
    IMapper<PlayerDto, PlayerState> mapper,
    ICurrentUser currentUser) : ApiControllerBase
{
    [HttpPut("source")]
    public Task<ActionResult<PlayerDto>> SelectSource(PlayerSourceDto dto) =>
        ToResult(playerStateService.SelectSourceAsync(currentUser.Id, dto.SourceId!.Value, IfMatch));

    [HttpPost("play")]
    public Task<ActionResult<PlayerDto>> Play() => ToResult(playerStateService.PlayAsync(currentUser.Id, IfMatch));

    [HttpPost("pause")]
    public Task<ActionResult<PlayerDto>> Pause() => ToResult(playerStateService.PauseAsync(currentUser.Id, IfMatch));

    [HttpPut("volume")]
    public Task<ActionResult<PlayerDto>> SetVolume(PlayerVolumeDto dto) =>
        ToResult(playerStateService.SetVolumeAsync(currentUser.Id, dto.Volume!.Value, IfMatch));

    private async Task<ActionResult<PlayerDto>> ToResult(Task<IMethodResponse<PlayerState>> command)
    {
        var result = await command;
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }
}
