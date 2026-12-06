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
[Route("api/v{version:apiVersion}/todos")]
[Produces("application/json")]
public class TodosController(
    ITodoItemService todoItemService,
    IMapper<TodoDto, TodoItem> mapper,
    ICurrentUser currentUser) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TodoDto>>> GetAll([FromQuery] bool done = false)
    {
        var result = done
            ? await todoItemService.GetDoneAsync(currentUser.Id)
            : await todoItemService.GetOpenAsync(currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)!.ToList()) : ToProblem(result.Error);
    }

    [HttpPost]
    public async Task<ActionResult<TodoDto>> Create(TodoDto dto)
    {
        var result = await todoItemService.CreateAsync(mapper.Map(dto with { Id = Guid.Empty })!, currentUser.Id);
        return result.Successful ? StatusCode(StatusCodes.Status201Created, mapper.Map(result.Value)) : ToProblem(result.Error);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TodoDto>> Update(Guid id, TodoDto dto)
    {
        var result = await todoItemService.UpdateAsync(id, mapper.Map(dto)!, IfMatch, currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var result = await todoItemService.RemoveAsync(id, IfMatch, currentUser.Id);
        return result.Successful ? NoContent() : ToProblem(result.Error);
    }

    [HttpPost("{id:guid}/complete")]
    public async Task<ActionResult<TodoDto>> Complete(Guid id)
    {
        var result = await todoItemService.CompleteAsync(id, currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }

    [HttpPost("{id:guid}/reopen")]
    public async Task<ActionResult<TodoDto>> Reopen(Guid id)
    {
        var result = await todoItemService.ReopenAsync(id, currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)) : ToProblem(result.Error);
    }

    // The full id list replaces If-Match here: a list built from stale data no longer matches the open tasks.
    [HttpPut("order")]
    public async Task<ActionResult<IEnumerable<TodoDto>>> Reorder(TodoOrderDto dto)
    {
        var result = await todoItemService.ReorderAsync(dto.Ids, currentUser.Id);
        return result.Successful ? Ok(mapper.Map(result.Value)!.ToList()) : ToProblem(result.Error);
    }
}
