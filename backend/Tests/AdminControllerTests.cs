using System.Reflection;
using Base.Authorization;
using Domain;
using DTO.Web;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Web.MVC.Controllers;
using Web.MVC.Models;

namespace Tests;

public class AdminControllerTests
{
    private ApiTestHost _host = default!;
    private TestCurrentUser _admin = default!;

    [SetUp]
    public void SetUp()
    {
        _host = new ApiTestHost();
        _admin = new TestCurrentUser(Guid.NewGuid());
        _admin.Granted.UnionWith(["music-sources.read", "music-sources.create", "music-sources.update", "music-sources.delete"]);
    }

    [TearDown]
    public void TearDown() => _host.Dispose();

    [Test]
    public async Task Index_WithoutAdminPermissions_ForbidsWithCookieScheme()
    {
        var user = new TestCurrentUser(Guid.NewGuid());
        user.Granted.Add("music-sources.read");

        var result = await _host.Request(user.Id).AdminController(user).Index(null);

        Assert.That(result, Is.TypeOf<ForbidResult>());
        Assert.That(((ForbidResult)result).AuthenticationSchemes, Is.EqualTo(new[] { CookieAuthenticationDefaults.AuthenticationScheme }));
    }

    [Test]
    public async Task Index_ListsAllSourcesBySortOrderIncludingInactive()
    {
        await CreateSourceAsync("Second", isActive: true, sortOrder: 2);
        await CreateSourceAsync("Hidden", isActive: false, sortOrder: 1);
        await CreateSourceAsync("First", isActive: true, sortOrder: 0);

        var model = await IndexModelAsync(null);

        Assert.Multiple(() =>
        {
            Assert.That(model.Sources.Select(source => source.Title), Is.EqualTo(new[] { "First", "Hidden", "Second" }));
            Assert.That(model.DeleteTarget, Is.Null);
            Assert.That(model.CanCreate && model.CanUpdate && model.CanDelete, Is.True);
        });
    }

    [Test]
    public async Task Index_DeleteQuery_OpensDialogForThatSource()
    {
        var source = await CreateSourceAsync("Lush", isActive: false);

        var model = await IndexModelAsync(source.Id);

        Assert.That(model.DeleteTarget?.Title, Is.EqualTo("Lush"));
    }

    [Test]
    public async Task Index_DeleteQueryWithoutDeletePermission_OpensNoDialog()
    {
        var source = await CreateSourceAsync("Lush", isActive: false);
        _admin.Granted.Remove("music-sources.delete");

        var model = await IndexModelAsync(source.Id);

        Assert.Multiple(() =>
        {
            Assert.That(model.DeleteTarget, Is.Null);
            Assert.That(model.CanDelete, Is.False);
        });
    }

    [Test]
    public async Task Create_Valid_SavesAndRedirectsWithMessage()
    {
        var controller = Admin();

        var result = await controller.Create(new MusicSourceDto { Title = "Groove Salad", StreamUrl = "https://ice1.somafm.com/groovesalad-128-mp3", IsActive = true, SortOrder = 1 });

        var stored = (await _host.Request(_admin.Id).SourceService.GetActiveAsync()).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(result, Is.TypeOf<RedirectToActionResult>().With.Property(nameof(RedirectToActionResult.ActionName)).EqualTo(nameof(AdminController.Index)));
            Assert.That(controller.TempData[AdminController.StatusMessageKey], Is.EqualTo("Source “Groove Salad” was saved."));
            Assert.That(stored.Single().StreamUrl, Is.EqualTo("https://ice1.somafm.com/groovesalad-128-mp3"));
        });
    }

    [Test]
    public async Task Create_HttpStream_ReturnsFormWithDomainError()
    {
        var controller = Admin();

        var result = await controller.Create(new MusicSourceDto { Title = "Lofi", StreamUrl = "http://example.com/lofi" });

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(result, Is.TypeOf<ViewResult>().With.Property(nameof(ViewResult.ViewName)).EqualTo("Form"));
            Assert.That(controller.ModelState[string.Empty]!.Errors.Single().ErrorMessage, Does.Contain("https://"));
            Assert.That((await _host.Request(_admin.Id).SourceService.GetAllAsync()).Value, Is.Empty);
        });
    }

    [Test]
    public async Task Create_InvalidModel_ReturnsFormWithoutSaving()
    {
        var controller = Admin();
        controller.ModelState.AddModelError(nameof(MusicSourceDto.Title), "The Title field is required.");

        var result = await controller.Create(new MusicSourceDto { StreamUrl = "https://example.com" });

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(result, Is.TypeOf<ViewResult>());
            Assert.That((await _host.Request(_admin.Id).SourceService.GetAllAsync()).Value, Is.Empty);
        });
    }

    [Test]
    public async Task Edit_LoadsSourceIntoForm()
    {
        var source = await CreateSourceAsync("Drone Zone", isActive: true);

        var result = await Admin().Edit(source.Id);

        Assert.That(((ViewResult)result).Model, Is.TypeOf<MusicSourceDto>().With.Property(nameof(MusicSourceDto.Title)).EqualTo("Drone Zone"));
    }

    [Test]
    public async Task Edit_UnknownSource_ReturnsNotFound()
    {
        Assert.That(await Admin().Edit(Guid.NewGuid()), Is.TypeOf<NotFoundResult>());
    }

    [Test]
    public async Task Edit_CurrentToken_Saves()
    {
        var source = await CreateSourceAsync("Drone Zone", isActive: true);

        var result = await Admin().Edit(source.Id, Dto(source) with { Title = "Drone Zone 2" });

        var stored = (await _host.Request(_admin.Id).SourceService.GetByIdAsync(source.Id)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(result, Is.TypeOf<RedirectToActionResult>());
            Assert.That(stored.Title, Is.EqualTo("Drone Zone 2"));
        });
    }

    [Test]
    public async Task Edit_StaleToken_ReturnsFormWithConflictAndKeepsSource()
    {
        var source = await CreateSourceAsync("Drone Zone", isActive: true);
        var controller = Admin();

        var result = await controller.Edit(source.Id, Dto(source) with { Title = "Changed", ConcurrencyToken = "stale" });

        var stored = (await _host.Request(_admin.Id).SourceService.GetByIdAsync(source.Id)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(result, Is.TypeOf<ViewResult>());
            Assert.That(controller.ModelState[string.Empty]!.Errors.Single().ErrorMessage, Does.Contain("changed by someone else"));
            Assert.That(stored.Title, Is.EqualTo("Drone Zone"));
        });
    }

    [Test]
    public async Task Delete_CurrentToken_RemovesAndRedirectsWithMessage()
    {
        var source = await CreateSourceAsync("Lush", isActive: false);
        var controller = Admin();

        var result = await controller.Delete(source.Id, source.ConcurrencyToken);

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(result, Is.TypeOf<RedirectToActionResult>());
            Assert.That(controller.TempData[AdminController.StatusMessageKey], Is.EqualTo("Source “Lush” was deleted."));
            Assert.That((await _host.Request(_admin.Id).SourceService.GetAllAsync()).Value, Is.Empty);
        });
    }

    [Test]
    public async Task Delete_StaleToken_KeepsSourceAndShowsError()
    {
        var source = await CreateSourceAsync("Lush", isActive: false);
        var controller = Admin();

        await controller.Delete(source.Id, "stale");

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(controller.TempData[AdminController.ErrorMessageKey], Does.Contain("changed by someone else"));
            Assert.That((await _host.Request(_admin.Id).SourceService.GetAllAsync()).Value, Has.Exactly(1).Items);
        });
    }

    [Test]
    public void SignIn_SignedIn_RedirectsToList()
    {
        Assert.That(Admin().SignInPage(), Is.TypeOf<RedirectToActionResult>());
    }

    [Test]
    public void SignIn_Anonymous_ShowsSignInPage()
    {
        var anonymous = new TestCurrentUser(Guid.Empty, isAuthenticated: false);

        Assert.That(_host.Request(Guid.Empty).AdminController(anonymous).SignInPage(), Is.TypeOf<ViewResult>());
    }

    [Test]
    public void Controller_UsesCookieSchemeAndAdminRoute()
    {
        Assert.Multiple(() =>
        {
            Assert.That(typeof(AdminController).GetCustomAttribute<AuthorizeAttribute>()?.AuthenticationSchemes, Is.EqualTo(CookieAuthenticationDefaults.AuthenticationScheme));
            Assert.That(typeof(AdminController).GetCustomAttribute<RouteAttribute>()?.Template, Is.EqualTo("admin"));
            Assert.That(AdminController.SignInPath, Is.EqualTo("/admin/sign-in"));
            Assert.That(AdminController.AccessDeniedPath, Is.EqualTo("/admin/access-denied"));
            Assert.That(typeof(AdminController).GetMethod(nameof(AdminController.SignInPage))!.GetCustomAttribute<AllowAnonymousAttribute>(), Is.Not.Null);
        });
    }

    [TestCase(nameof(AdminController.Create), "music-sources.create")]
    [TestCase(nameof(AdminController.Edit), "music-sources.update")]
    [TestCase(nameof(AdminController.Delete), "music-sources.delete")]
    public void WriteActions_RequireTheirPermission(string action, string permission)
    {
        var policies = typeof(AdminController).GetMethods()
            .Where(method => method.Name == action)
            .Select(method => method.GetCustomAttribute<RequirePermissionAttribute>()?.Policy)
            .ToList();

        Assert.That(policies, Is.Not.Empty.And.All.EqualTo(PermissionPolicyNames.For(permission)));
    }

    [Test]
    public void PostActions_ValidateAntiForgeryToken()
    {
        var posts = typeof(AdminController).GetMethods().Where(method => method.GetCustomAttribute<HttpPostAttribute>() != null).ToList();

        Assert.That(posts.Select(method => method.GetCustomAttribute<ValidateAntiForgeryTokenAttribute>()).ToList(), Has.Count.EqualTo(3).And.All.Not.Null);
    }

    private AdminController Admin() => _host.Request(_admin.Id).AdminController(_admin);

    private async Task<MusicSourceListViewModel> IndexModelAsync(Guid? delete)
    {
        var result = await Admin().Index(delete);
        return (MusicSourceListViewModel)((ViewResult)result).Model!;
    }

    private async Task<MusicSource> CreateSourceAsync(string title, bool isActive, int sortOrder = 0)
    {
        return (await _host.Request(_admin.Id).SourceService.CreateAsync(new MusicSource
        {
            Title = title,
            StreamUrl = $"https://stream.example.com/{title.Replace(' ', '-').ToLowerInvariant()}",
            IsActive = isActive,
            SortOrder = sortOrder
        })).Value!;
    }

    private static MusicSourceDto Dto(MusicSource source) => new()
    {
        Id = source.Id,
        ConcurrencyToken = source.ConcurrencyToken,
        Title = source.Title,
        StreamUrl = source.StreamUrl,
        IsActive = source.IsActive,
        SortOrder = source.SortOrder
    };
}
