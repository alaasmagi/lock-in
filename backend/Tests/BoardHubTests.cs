using System.Reflection;
using Domain;
using DTO.Web;
using DTO.Web.Mappers;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Web.API.Hubs;
using Web.Configuration;

namespace Tests;

public class BoardHubTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    [Test]
    public async Task OnConnected_JoinsTheUsersGroup()
    {
        var userId = Guid.NewGuid();
        var groups = new FakeGroupManager();
        var hub = new BoardHub(new TestCurrentUser(userId), new TestTimeProvider(Now))
        {
            Context = new FakeCallerContext("connection-1"),
            Groups = groups
        };

        await hub.OnConnectedAsync();

        Assert.That(groups.Added, Is.EqualTo(new[] { ("connection-1", $"user:{userId}") }));
    }

    [Test]
    public void GetServerTime_ReturnsTimeProviderTime()
    {
        var hub = new BoardHub(new TestCurrentUser(Guid.NewGuid()), new TestTimeProvider(Now));

        Assert.That(hub.GetServerTime(), Is.EqualTo(Now));
    }

    [Test]
    public void Hub_RequiresBearerAuthentication()
    {
        var attribute = typeof(BoardHub).GetCustomAttribute<AuthorizeAttribute>();

        Assert.That(attribute?.AuthenticationSchemes, Is.EqualTo(JwtBearerDefaults.AuthenticationScheme));
    }

    [Test]
    public async Task Notifier_SendsUserEventsToTheUsersGroupAsDtos()
    {
        var userId = Guid.NewGuid();
        var hubContext = new FakeHubContext();
        var notifier = CreateNotifier(hubContext);
        var timer = new TimerState { Status = TimerStatus.Running, PhaseDurationMs = 1_500_000, EndsAt = Now, PhaseStartedAt = Now, ConcurrencyToken = "t" };

        await notifier.TimerChangedAsync(userId, new TimerSnapshot(timer, new PomodoroSettings(), Now));
        await notifier.PlayerChangedAsync(userId, new PlayerState { Volume = 70, ConcurrencyToken = "p" });
        await notifier.TodosChangedAsync(userId, [new TodoItem { Title = "Task" }]);
        await notifier.SettingsChangedAsync(userId, new PomodoroSettings { FocusMinutes = 30 });

        Assert.Multiple(() =>
        {
            Assert.That(hubContext.Sent.Select(s => s.Target), Is.All.EqualTo($"group:user:{userId}"));
            Assert.That(hubContext.Sent.Select(s => s.Method), Is.EqualTo(new[] { "TimerChanged", "PlayerChanged", "TodosChanged", "SettingsChanged" }));
            Assert.That(hubContext.Sent[0].Payload, Is.TypeOf<TimerDto>().With.Property(nameof(TimerDto.Status)).EqualTo("Running"));
            Assert.That(hubContext.Sent[1].Payload, Is.TypeOf<PlayerDto>().With.Property(nameof(PlayerDto.Volume)).EqualTo(70));
            Assert.That(((List<TodoDto>)hubContext.Sent[2].Payload!).Single().Title, Is.EqualTo("Task"));
            Assert.That(hubContext.Sent[3].Payload, Is.TypeOf<SettingsDto>().With.Property(nameof(SettingsDto.FocusMinutes)).EqualTo(30));
        });
    }

    [Test]
    public async Task Notifier_SendsSourcesToEveryone()
    {
        var hubContext = new FakeHubContext();

        await CreateNotifier(hubContext).SourcesChangedAsync([new MusicSource { Title = "Lofi", StreamUrl = "https://example.com" }]);

        Assert.Multiple(() =>
        {
            Assert.That(hubContext.Sent.Single().Target, Is.EqualTo("all"));
            Assert.That(hubContext.Sent.Single().Method, Is.EqualTo("SourcesChanged"));
            Assert.That(((List<MusicSourceDto>)hubContext.Sent.Single().Payload!).Single().Title, Is.EqualTo("Lofi"));
        });
    }

    [Test]
    public void QueryToken_OnHubPath_IsUsed()
    {
        var context = CreateMessageContext("/hubs/board/negotiate", "?access_token=jwt");

        HubTokenAuthentication.ReadQueryToken(context);

        Assert.That(context.Token, Is.EqualTo("jwt"));
    }

    [TestCase("/api/v1/state")]
    [TestCase("/admin")]
    [TestCase("/hubs/other")]
    public void QueryToken_OutsideHubPath_IsIgnored(string path)
    {
        var context = CreateMessageContext(path, "?access_token=jwt");

        HubTokenAuthentication.ReadQueryToken(context);

        Assert.That(context.Token, Is.Null);
    }

    [Test]
    public void QueryToken_ExistingToken_IsKept()
    {
        var context = CreateMessageContext("/hubs/board", "?access_token=jwt");
        context.Token = "header";

        HubTokenAuthentication.ReadQueryToken(context);

        Assert.That(context.Token, Is.EqualTo("header"));
    }

    private static BoardHubNotifier CreateNotifier(FakeHubContext hubContext)
    {
        return new BoardHubNotifier(hubContext, new TimerDtoMapper(), new PlayerDtoMapper(), new TodoDtoMapper(),
            new SettingsDtoMapper(), new MusicSourceDtoMapper());
    }

    private static MessageReceivedContext CreateMessageContext(string path, string query)
    {
        var httpContext = new DefaultHttpContext();
        httpContext.Request.Path = path;
        httpContext.Request.QueryString = new QueryString(query);
        var scheme = new AuthenticationScheme(JwtBearerDefaults.AuthenticationScheme, null, typeof(JwtBearerHandler));
        return new MessageReceivedContext(httpContext, scheme, new JwtBearerOptions());
    }

    private class FakeCallerContext(string connectionId) : HubCallerContext
    {
        public override string ConnectionId => connectionId;
        public override string? UserIdentifier => null;
        public override System.Security.Claims.ClaimsPrincipal? User => null;
        public override IDictionary<object, object?> Items { get; } = new Dictionary<object, object?>();
        public override Microsoft.AspNetCore.Http.Features.IFeatureCollection Features { get; } = new Microsoft.AspNetCore.Http.Features.FeatureCollection();
        public override CancellationToken ConnectionAborted => CancellationToken.None;

        public override void Abort()
        {
        }
    }

    private class FakeGroupManager : IGroupManager
    {
        public List<(string ConnectionId, string Group)> Added { get; } = [];

        public Task AddToGroupAsync(string connectionId, string groupName, CancellationToken cancellationToken = default)
        {
            Added.Add((connectionId, groupName));
            return Task.CompletedTask;
        }

        public Task RemoveFromGroupAsync(string connectionId, string groupName, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private class FakeHubContext : IHubContext<BoardHub>
    {
        public List<(string Target, string Method, object? Payload)> Sent { get; } = [];

        public IHubClients Clients => new FakeClients(this);
        public IGroupManager Groups => new FakeGroupManager();

        private class FakeClients(FakeHubContext owner) : IHubClients
        {
            public IClientProxy All => new Proxy(owner, "all");
            public IClientProxy Group(string groupName) => new Proxy(owner, $"group:{groupName}");
            public IClientProxy AllExcept(IReadOnlyList<string> excludedConnectionIds) => throw new NotSupportedException();
            public IClientProxy Client(string connectionId) => throw new NotSupportedException();
            public IClientProxy Clients(IReadOnlyList<string> connectionIds) => throw new NotSupportedException();
            public IClientProxy GroupExcept(string groupName, IReadOnlyList<string> excludedConnectionIds) => throw new NotSupportedException();
            public IClientProxy Groups(IReadOnlyList<string> groupNames) => throw new NotSupportedException();
            public IClientProxy User(string userId) => throw new NotSupportedException();
            public IClientProxy Users(IReadOnlyList<string> userIds) => throw new NotSupportedException();
        }

        private class Proxy(FakeHubContext owner, string target) : IClientProxy
        {
            public Task SendCoreAsync(string method, object?[] args, CancellationToken cancellationToken = default)
            {
                owner.Sent.Add((target, method, args.SingleOrDefault()));
                return Task.CompletedTask;
            }
        }
    }
}
