using Base.Authorization;
using Base.Contracts.Authorization;
using Base.Contracts.DTO;
using Base.DTO;
using Contracts.Application;
using Domain;
using DTO.Web;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Web.API.Controllers;
using Web.Configuration;
using Web.MVC.Models;

namespace Web.MVC.Controllers;

// The cookie scheme sends signed-out users to the sign-in page and missing permissions to access denied.
[Authorize(AuthenticationSchemes = CookieAuthenticationDefaults.AuthenticationScheme)]
[Route("admin")]
public class AdminController(
    IMusicSourceService musicSourceService,
    IMapper<MusicSourceDto, MusicSource> mapper,
    ICurrentUser currentUser) : Controller
{
    public const string SignInPath = "/admin/sign-in";
    public const string AccessDeniedPath = "/admin/access-denied";
    public const string StatusMessageKey = "StatusMessage";
    public const string ErrorMessageKey = "ErrorMessage";
    private const string Module = MusicSourcesController.Module;
    private const string FormView = "Form";

    [HttpGet("")]
    public async Task<IActionResult> Index(Guid? delete)
    {
        var canCreate = currentUser.HasPermission(Module, Actions.Create);
        var canUpdate = currentUser.HasPermission(Module, AppActions.Update);
        var canDelete = currentUser.HasPermission(Module, Actions.Delete);
        if (!canCreate && !canUpdate && !canDelete)
        {
            return Forbid(CookieAuthenticationDefaults.AuthenticationScheme);
        }

        var result = await musicSourceService.GetAllAsync();
        var sources = mapper.Map(result.Value!.OrderBy(source => source.SortOrder).ThenBy(source => source.Title))!.ToList();

        return View(new MusicSourceListViewModel
        {
            Sources = sources,
            DeleteTarget = canDelete ? sources.FirstOrDefault(source => source.Id == delete) : null,
            CanCreate = canCreate,
            CanUpdate = canUpdate,
            CanDelete = canDelete
        });
    }

    [AllowAnonymous]
    [HttpGet("sign-in")]
    public IActionResult SignInPage()
    {
        return currentUser.IsAuthenticated ? RedirectToAction(nameof(Index)) : View("SignIn");
    }

    [HttpGet("access-denied")]
    public IActionResult AccessDenied()
    {
        return View();
    }

    [HttpGet("sources/new")]
    [RequirePermission(Module, Actions.Create)]
    public IActionResult Create()
    {
        return View(FormView, new MusicSourceDto { IsActive = true });
    }

    [HttpPost("sources/new")]
    [ValidateAntiForgeryToken]
    [RequirePermission(Module, Actions.Create)]
    public async Task<IActionResult> Create(MusicSourceDto dto)
    {
        if (!ModelState.IsValid)
        {
            return View(FormView, dto);
        }

        var result = await musicSourceService.CreateAsync(mapper.Map(dto with { Id = Guid.Empty })!);
        return Saved(result, dto);
    }

    [HttpGet("sources/{id:guid}/edit")]
    [RequirePermission(Module, AppActions.Update)]
    public async Task<IActionResult> Edit(Guid id)
    {
        var result = await musicSourceService.GetByIdAsync(id);
        return result.Successful ? View(FormView, mapper.Map(result.Value)) : NotFound();
    }

    [HttpPost("sources/{id:guid}/edit")]
    [ValidateAntiForgeryToken]
    [RequirePermission(Module, AppActions.Update)]
    public async Task<IActionResult> Edit(Guid id, MusicSourceDto dto)
    {
        dto = dto with { Id = id };
        if (!ModelState.IsValid)
        {
            return View(FormView, dto);
        }

        // The token comes from the form, so a source changed since the page loaded is rejected.
        var result = await musicSourceService.UpdateAsync(id, mapper.Map(dto)!, dto.ConcurrencyToken);
        return Saved(result, dto);
    }

    [HttpPost("sources/{id:guid}/delete")]
    [ValidateAntiForgeryToken]
    [RequirePermission(Module, Actions.Delete)]
    public async Task<IActionResult> Delete(Guid id, string? concurrencyToken)
    {
        var existing = await musicSourceService.GetByIdAsync(id);
        if (!existing.Successful)
        {
            return NotFound();
        }

        var result = await musicSourceService.RemoveAsync(id, concurrencyToken);
        if (result.Successful)
        {
            TempData[StatusMessageKey] = $"Source “{existing.Value!.Title}” was deleted.";
        }
        else
        {
            TempData[ErrorMessageKey] = MessageFor(result.Error);
        }

        return RedirectToAction(nameof(Index));
    }

    private IActionResult Saved(IMethodResponse<MusicSource> result, MusicSourceDto dto)
    {
        if (result.Successful)
        {
            TempData[StatusMessageKey] = $"Source “{result.Value!.Title}” was saved.";
            return RedirectToAction(nameof(Index));
        }

        if (result.Error?.Code == ErrorDefaults.Codes.NotFound)
        {
            return NotFound();
        }

        ModelState.AddModelError(string.Empty, MessageFor(result.Error));
        return View(FormView, dto);
    }

    private static string MessageFor(IError? error)
    {
        return error?.Code is ErrorDefaults.Codes.ConcurrencyConflict or ErrorDefaults.Codes.ConcurrencyTokenRequired
            ? "This source was changed by someone else. Reload the page and try again."
            : error?.Message ?? "The source could not be saved.";
    }
}
