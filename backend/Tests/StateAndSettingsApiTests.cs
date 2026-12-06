using System.Reflection;
using Base.Authorization;
using Domain;
using DTO.Web;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.AspNetCore.RateLimiting;
using Web.API.Controllers;
using Web.Configuration;
using static Tests.ActionResults;

namespace Tests;

public class StateAndSettingsApiTests
{
    private static readonly Type[] LockInControllers =
    [
        typeof(StateController), typeof(TodosController), typeof(SettingsController),
        typeof(TimerController), typeof(PlayerController), typeof(MusicSourcesController)
    ];

    private ApiTestHost _host = default!;
    private Guid _userId;

    [SetUp]
    public void SetUp()
    {
        _host = new ApiTestHost();
        _userId = Guid.NewGuid();
    }

    [TearDown]
    public void TearDown() => _host.Dispose();

    [Test]
    public async Task State_FirstRequest_CreatesDefaultsAndReturnsEverything()
    {
        await _host.Request(Guid.Empty).SourceService.CreateAsync(new MusicSource { Title = "Lofi", StreamUrl = "https://example.com/lofi", IsActive = true });
        await _host.Request(_userId).TodoService.CreateAsync(new TodoItem { Title = "Task" }, _userId);

        var result = await _host.Request(_userId).StateController.Get();

        var state = ValueOf(result);
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(200));
            Assert.That(state.Timer.Status, Is.EqualTo("Idle"));
            Assert.That(state.Timer.DurationMs, Is.EqualTo(1_500_000));
            Assert.That(state.Player.Volume, Is.EqualTo(50));
            Assert.That(state.Settings.FocusMinutes, Is.EqualTo(25));
            Assert.That(state.Todos.Select(todo => todo.Title), Is.EqualTo(new[] { "Task" }));
            Assert.That(state.Sources.Select(source => source.Title), Is.EqualTo(new[] { "Lofi" }));
            Assert.That(state.ServerTime, Is.EqualTo(ApiTestHost.Start));
        });
    }

    [Test]
    public async Task State_RepeatedRequests_KeepOneRowPerUser()
    {
        var first = ValueOf(await _host.Request(_userId).StateController.Get());
        var second = ValueOf(await _host.Request(_userId).StateController.Get());

        Assert.Multiple(() =>
        {
            Assert.That(second.Timer.ConcurrencyToken, Is.EqualTo(first.Timer.ConcurrencyToken));
            Assert.That(second.Player.ConcurrencyToken, Is.EqualTo(first.Player.ConcurrencyToken));
            Assert.That(second.Settings.ConcurrencyToken, Is.EqualTo(first.Settings.ConcurrencyToken));
        });
    }

    [Test]
    public async Task Settings_UpdateWithCurrentToken_Applies()
    {
        var settings = ValueOf(await _host.Request(_userId).SettingsController.Get());

        var result = await _host.Request(_userId, settings.ConcurrencyToken).SettingsController.Update(settings with
        {
            FocusMinutes = 50,
            AutoStartFocus = true
        });

        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(200));
            Assert.That(ValueOf(result).FocusMinutes, Is.EqualTo(50));
            Assert.That(ValueOf(result).AutoStartFocus, Is.True);
        });
    }

    [Test]
    public async Task Settings_StaleIfMatch_Returns412AndChangesNothing()
    {
        var settings = ValueOf(await _host.Request(_userId).SettingsController.Get());

        var result = await _host.Request(_userId, "stale").SettingsController.Update(settings with { FocusMinutes = 50 });

        var stored = ValueOf(await _host.Request(_userId).SettingsController.Get());
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(412));
            Assert.That(stored.FocusMinutes, Is.EqualTo(25));
            Assert.That(stored.ConcurrencyToken, Is.EqualTo(settings.ConcurrencyToken));
        });
    }

    [Test]
    public async Task Settings_OutOfRange_Returns400()
    {
        var settings = ValueOf(await _host.Request(_userId).SettingsController.Get());

        var result = await _host.Request(_userId, settings.ConcurrencyToken).SettingsController.Update(settings with { LongBreakEvery = 1 });

        Assert.That(StatusOf(result), Is.EqualTo(400));
    }

    [TestCaseSource(nameof(LockInControllers))]
    public void Controller_UsesBearerAuthAndRateLimitPolicy(Type controller)
    {
        Assert.Multiple(() =>
        {
            Assert.That(controller.GetCustomAttribute<AuthorizeAttribute>()?.AuthenticationSchemes, Is.EqualTo(JwtBearerDefaults.AuthenticationScheme));
            Assert.That(controller.GetCustomAttribute<EnableRateLimitingAttribute>()?.PolicyName, Is.EqualTo(RateLimitPolicies.Api));
            Assert.That(controller.GetCustomAttribute<RouteAttribute>()?.Template, Does.StartWith("api/v{version:apiVersion}/"));
        });
    }

    [Test]
    public void MusicSources_RequiresReadPermission()
    {
        var attribute = typeof(MusicSourcesController).GetMethod(nameof(MusicSourcesController.GetActive))!
            .GetCustomAttribute<RequirePermissionAttribute>();

        Assert.That(attribute?.Policy, Is.EqualTo(PermissionPolicyNames.For("music-sources", AppActions.Read)));
    }

    [Test]
    public void Routes_MatchTheSpec()
    {
        var routes = LockInControllers
            .SelectMany(controller => controller.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
                .SelectMany(method => method.GetCustomAttributes<HttpMethodAttribute>()
                    .Select(http => $"{http.HttpMethods.Single()} {Combine(controller, http.Template)}")))
            .ToList();

        Assert.That(routes, Is.EquivalentTo(new[]
        {
            "GET state",
            "GET todos", "POST todos", "PUT todos/{id:guid}", "DELETE todos/{id:guid}",
            "POST todos/{id:guid}/complete", "POST todos/{id:guid}/reopen", "PUT todos/order",
            "GET settings", "PUT settings",
            "POST timer/start", "POST timer/pause", "POST timer/resume", "POST timer/skip", "POST timer/reset", "PUT timer/active-todo",
            "PUT player/source", "POST player/play", "POST player/pause", "PUT player/volume",
            "GET music-sources"
        }));
    }

    private static string Combine(Type controller, string? template)
    {
        var prefix = controller.GetCustomAttribute<RouteAttribute>()!.Template.Replace("api/v{version:apiVersion}/", string.Empty);
        return template == null ? prefix : $"{prefix}/{template}";
    }
}
