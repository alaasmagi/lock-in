using Application;
using Base.Contracts.Authorization;
using Contracts.External;
using DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess.Mappers;
using DTO.Web.Mappers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Web.API.Controllers;
using Web.MVC.Controllers;

namespace Tests;

internal class ApiTestHost : IDisposable
{
    public static readonly DateTimeOffset Start = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    private readonly SqliteConnection _connection;
    private readonly List<RequestScope> _scopes = [];

    public ApiTestHost()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
        using var context = CreateContext();
        context.Database.EnsureCreated();
    }

    public TestTimeProvider Time { get; } = new(Start);

    public RecordingNotifier Notifier { get; } = new();

    public RequestScope Request(Guid userId, string? ifMatch = null)
    {
        var scope = new RequestScope(CreateContext(), Time, Notifier, userId, ifMatch);
        _scopes.Add(scope);
        return scope;
    }

    public void Dispose()
    {
        _scopes.ForEach(scope => scope.Context.Dispose());
        _connection.Dispose();
    }

    private AppDbContext CreateContext()
    {
        return new SqliteAppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);
    }

    // SQLite cannot order or compare DateTimeOffset values, so tests store them as binary numbers.
    private class SqliteAppDbContext(DbContextOptions<AppDbContext> options) : AppDbContext(options)
    {
        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            configurationBuilder.Properties<DateTimeOffset>().HaveConversion<DateTimeOffsetToBinaryConverter>();
        }
    }
}

internal class RequestScope
{
    private readonly ICurrentUser _currentUser;
    private readonly string? _ifMatch;

    public RequestScope(AppDbContext context, TimeProvider time, IBoardNotifier notifier, Guid userId, string? ifMatch)
    {
        Context = context;
        _currentUser = new TestCurrentUser(userId);
        _ifMatch = ifMatch;

        var uow = new DataAccessUow(context);
        Todos = new TodoItemRepository(context, new TodoItemEntityMapper());
        Settings = new PomodoroSettingsRepository(context, new PomodoroSettingsEntityMapper());
        Timers = new TimerStateRepository(context, new TimerStateEntityMapper());
        Players = new PlayerStateRepository(context, new PlayerStateEntityMapper());
        Sources = new MusicSourceRepository(context, new MusicSourceEntityMapper());
        Sessions = new FocusSessionRepository(context, new FocusSessionEntityMapper());

        TodoService = new TodoItemService(Todos, Timers, Settings, uow, notifier, time);
        SettingsService = new PomodoroSettingsService(Settings, Timers, uow, notifier, time);
        TimerService = new TimerService(Timers, Settings, Sessions, Todos, uow, notifier, time);
        PlayerService = new PlayerStateService(Players, Sources, uow, notifier);
        SourceService = new MusicSourceService(Sources, Players, uow, notifier);
        BoardService = new BoardStateService(TimerService, PlayerService, TodoService, SourceService, time);
    }

    public AppDbContext Context { get; }
    public TodoItemRepository Todos { get; }
    public PomodoroSettingsRepository Settings { get; }
    public TimerStateRepository Timers { get; }
    public PlayerStateRepository Players { get; }
    public MusicSourceRepository Sources { get; }
    public FocusSessionRepository Sessions { get; }
    public TodoItemService TodoService { get; }
    public PomodoroSettingsService SettingsService { get; }
    public TimerService TimerService { get; }
    public PlayerStateService PlayerService { get; }
    public MusicSourceService SourceService { get; }
    public BoardStateService BoardService { get; }

    public TodosController TodosController => Configure(new TodosController(TodoService, new TodoDtoMapper(), _currentUser));
    public SettingsController SettingsController => Configure(new SettingsController(SettingsService, new SettingsDtoMapper(), _currentUser));
    public TimerController TimerController => Configure(new TimerController(TimerService, new TimerDtoMapper(), _currentUser));
    public PlayerController PlayerController => Configure(new PlayerController(PlayerService, new PlayerDtoMapper(), _currentUser));
    public MusicSourcesController MusicSourcesController => Configure(new MusicSourcesController(SourceService, new MusicSourceDtoMapper()));

    public AdminController AdminController(TestCurrentUser user)
    {
        var controller = Configure(new AdminController(SourceService, new MusicSourceDtoMapper(), user));
        controller.TempData = new TempDataDictionary(controller.HttpContext, new TestTempDataProvider());
        return controller;
    }

    public StateController StateController => Configure(new StateController(
        BoardService,
        new StateDtoMapper(new TimerDtoMapper(), new PlayerDtoMapper(), new SettingsDtoMapper(), new TodoDtoMapper(), new MusicSourceDtoMapper()),
        _currentUser));

    private T Configure<T>(T controller) where T : ControllerBase
    {
        var httpContext = new DefaultHttpContext();
        if (_ifMatch != null)
        {
            httpContext.Request.Headers.IfMatch = _ifMatch;
        }

        controller.ControllerContext = new ControllerContext { HttpContext = httpContext };
        controller.ProblemDetailsFactory = new TestProblemDetailsFactory();
        return controller;
    }

    private class TestTempDataProvider : ITempDataProvider
    {
        private IDictionary<string, object> _values = new Dictionary<string, object>();

        public IDictionary<string, object> LoadTempData(HttpContext context) => _values;

        public void SaveTempData(HttpContext context, IDictionary<string, object> values) => _values = values;
    }

    private class TestProblemDetailsFactory : ProblemDetailsFactory
    {
        public override ProblemDetails CreateProblemDetails(HttpContext httpContext, int? statusCode = null, string? title = null,
            string? type = null, string? detail = null, string? instance = null)
        {
            return new ProblemDetails { Status = statusCode, Title = title, Detail = detail };
        }

        public override ValidationProblemDetails CreateValidationProblemDetails(HttpContext httpContext, ModelStateDictionary modelStateDictionary,
            int? statusCode = null, string? title = null, string? type = null, string? detail = null, string? instance = null)
        {
            return new ValidationProblemDetails(modelStateDictionary) { Status = statusCode, Title = title, Detail = detail };
        }
    }
}

internal class TestCurrentUser(Guid id, bool isAuthenticated = true) : ICurrentUser
{
    public HashSet<string> Granted { get; } = [];

    public bool IsAuthenticated => isAuthenticated;
    public Guid Id => id;
    public string? Email => "user@example.com";
    public string? Name => "Full Name";
    public bool IsService => false;
    public string? ClientId => null;
    public IReadOnlySet<string> Permissions => Granted;

    public bool HasPermission(string module, string action) => Permissions.Contains($"{module}.{action}");
}

internal class TestTimeProvider(DateTimeOffset utcNow) : TimeProvider
{
    private DateTimeOffset _utcNow = utcNow;

    public override DateTimeOffset GetUtcNow() => _utcNow;

    public void Advance(TimeSpan delta) => _utcNow += delta;
}

internal static class ActionResults
{
    public static int? StatusOf(IActionResult? result) => (result as IStatusCodeActionResult)?.StatusCode;

    public static int? StatusOf<T>(ActionResult<T> result) => StatusOf(result.Result);

    public static T ValueOf<T>(ActionResult<T> result) => (T)((ObjectResult)result.Result!).Value!;
}

internal class RecordingNotifier : IBoardNotifier
{
    public List<(string Name, Guid? UserId, object Payload)> Events { get; } = [];

    public Task TimerChangedAsync(Guid userId, TimerSnapshot timer) => Record("TimerChanged", userId, timer);

    public Task PlayerChangedAsync(Guid userId, PlayerState player) => Record("PlayerChanged", userId, player);

    public Task TodosChangedAsync(Guid userId, IReadOnlyList<TodoItem> openTodos) => Record("TodosChanged", userId, openTodos);

    public Task SettingsChangedAsync(Guid userId, PomodoroSettings settings) => Record("SettingsChanged", userId, settings);

    public Task SourcesChangedAsync(IReadOnlyList<MusicSource> activeSources) => Record("SourcesChanged", null, activeSources);

    public IEnumerable<string> Names => Events.Select(e => e.Name);

    private Task Record(string name, Guid? userId, object payload)
    {
        lock (Events)
        {
            Events.Add((name, userId, payload));
        }

        return Task.CompletedTask;
    }
}
