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
[Route("api/v{version:apiVersion}/timer")]
[Produces("application/json")]
public class TimerController(
    ITimerService timerService,
    IMapper<TimerDto, TimerSnapshot> mapper,
    ICurrentUser currentUser) : ApiControllerBase
{
    [HttpPost("start")]
    public Task<ActionResult<TimerDto>> Start() => ToResult(timerService.StartAsync(currentUser.Id, IfMatch));

    [HttpPost("pause")]
    public Task<ActionResult<TimerDto>> Pause() => ToResult(timerService.PauseAsync(currentUser.Id, IfMatch));

    [HttpPost("resume")]
    public Task<ActionResult<TimerDto>> Resume() => ToResult(timerService.ResumeAsync(currentUser.Id, IfMatch));

    [HttpPost("skip")]
    public Task<ActionResult<TimerDto>> Skip() => ToResult(timerService.SkipAsync(currentUser.Id, IfMatch));

    [HttpPost("reset")]
    public Task<ActionResult<TimerDto>> Reset() => ToResult(timerService.ResetAsync(currentUser.Id, IfMatch));

    [HttpPut("active-todo")]
    public Task<ActionResult<TimerDto>> SetActiveTodo(ActiveTodoDto dto) =>
        ToResult(timerService.SetActiveTodoAsync(currentUser.Id, dto.TodoId, IfMatch));

    private async Task<ActionResult<TimerDto>> ToResult(Task<IMethodResponse<TimerSnapshot>> command)
    {
        var result = await command;
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }
}
