using Application;
using Base.DTO;
using DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess.Mappers;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Tests;

public class RepositoryTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    private SqliteConnection _connection = default!;
    private AppDbContext _context = default!;
    private DataAccessUow _uow = default!;
    private TodoItemRepository _todos = default!;
    private PomodoroSettingsRepository _settings = default!;
    private TimerStateRepository _timers = default!;
    private PlayerStateRepository _players = default!;
    private MusicSourceRepository _sources = default!;
    private FocusSessionRepository _sessions = default!;
    private Guid _userId;

    [SetUp]
    public void SetUp()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
        _context = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);
        _context.Database.EnsureCreated();

        _uow = new DataAccessUow(_context);
        _todos = new TodoItemRepository(_context, new TodoItemEntityMapper());
        _settings = new PomodoroSettingsRepository(_context, new PomodoroSettingsEntityMapper());
        _timers = new TimerStateRepository(_context, new TimerStateEntityMapper());
        _players = new PlayerStateRepository(_context, new PlayerStateEntityMapper());
        _sources = new MusicSourceRepository(_context, new MusicSourceEntityMapper());
        _sessions = new FocusSessionRepository(_context, new FocusSessionEntityMapper());
        _userId = Guid.NewGuid();
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    [Test]
    public async Task Create_WithActor_SetsUserIdAndConcurrencyToken()
    {
        var created = await _todos.CreateAsync(new TodoItem { Title = "Task" }, _userId);
        await _uow.SaveChangesAsync();

        var stored = await _todos.GetByIdAsync(created.Value!.Id, _userId);

        Assert.Multiple(() =>
        {
            Assert.That(stored.Successful, Is.True);
            Assert.That(stored.Value!.UserId, Is.EqualTo(_userId));
            Assert.That(stored.Value.ConcurrencyToken, Is.Not.Empty);
        });
    }

    [Test]
    public async Task GetById_OtherUsersTodo_ReturnsNotFound()
    {
        var created = await _todos.CreateAsync(new TodoItem { Title = "Task" }, _userId);
        await _uow.SaveChangesAsync();

        var result = await _todos.GetByIdAsync(created.Value!.Id, Guid.NewGuid());

        Assert.That(result.Error?.Code, Is.EqualTo(ErrorDefaults.Codes.NotFound));
    }

    [Test]
    public async Task Update_StaleConcurrencyToken_ReturnsConflict()
    {
        var created = await _todos.CreateAsync(new TodoItem { Title = "Task" }, _userId);
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        var todo = created.Value!;
        todo.Title = "Changed";
        var result = await _todos.UpdateAsync(todo.Id, todo, "stale", _userId);

        Assert.That(result.Error?.Code, Is.EqualTo(ErrorDefaults.Codes.ConcurrencyConflict));
    }

    [Test]
    public async Task DeleteTodo_ClearsActiveTodoAndFocusSessionLink()
    {
        var todo = (await _todos.CreateAsync(new TodoItem { Title = "Task" }, _userId)).Value!;
        var timer = (await _timers.CreateAsync(new TimerState { ActiveTodoId = todo.Id }, _userId)).Value!;
        var session = (await _sessions.CreateAsync(CreateSession(todo.Id), _userId)).Value!;
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        await _todos.RemoveAsync(todo.Id, todo.ConcurrencyToken, _userId);
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        await Assert.MultipleAsync(async () =>
        {
            Assert.That((await _timers.GetByIdAsync(timer.Id, _userId)).Value!.ActiveTodoId, Is.Null);
            Assert.That((await _sessions.GetByIdAsync(session.Id, _userId)).Value!.TodoItemId, Is.Null);
        });
    }

    [Test]
    public async Task DeleteMusicSource_ClearsPlayerSource()
    {
        var source = (await _sources.CreateAsync(new MusicSource { Title = "Lofi", StreamUrl = "https://example.com" })).Value!;
        var player = (await _players.CreateAsync(new PlayerState { CurrentSourceId = source.Id }, _userId)).Value!;
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        await _sources.RemoveAsync(source.Id, source.ConcurrencyToken);
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        Assert.That((await _players.GetByIdAsync(player.Id, _userId)).Value!.CurrentSourceId, Is.Null);
    }

    [Test]
    public async Task RemoveFromIdentity_RemovesTheUsersDataAndKeepsOtherUsersData()
    {
        var appUsers = new AppUserRepository(_context, new AppUserEntityMapper());
        var service = new AppUserService(
            appUsers, new ProcessedMessageRepository(_context), _todos, _settings, _timers, _players, _sessions, _uow);
        var otherUserId = Guid.NewGuid();
        await appUsers.CreateAsync(AppUser.FromIdentity(_userId, "user@example.com", "user", "Full Name", null, null));
        var todo = (await _todos.CreateAsync(new TodoItem { Title = "Task" }, _userId)).Value!;
        await _timers.CreateAsync(new TimerState { ActiveTodoId = todo.Id }, _userId);
        await _sessions.CreateAsync(CreateSession(todo.Id), _userId);
        await _settings.CreateAsync(new PomodoroSettings(), _userId);
        await _players.CreateAsync(new PlayerState(), _userId);
        await _todos.CreateAsync(new TodoItem { Title = "Other" }, otherUserId);
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        var result = await service.RemoveFromIdentityAsync(Guid.NewGuid(), _userId);
        _context.ChangeTracker.Clear();

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That((await appUsers.ExistsAsync(_userId)).Value, Is.False);
            Assert.That((await _todos.GetCountAsync(_userId)).Value, Is.Zero);
            Assert.That((await _timers.GetCountAsync(_userId)).Value, Is.Zero);
            Assert.That((await _sessions.GetCountAsync(_userId)).Value, Is.Zero);
            Assert.That((await _settings.GetCountAsync(_userId)).Value, Is.Zero);
            Assert.That((await _players.GetCountAsync(_userId)).Value, Is.Zero);
            Assert.That((await _todos.GetCountAsync(otherUserId)).Value, Is.EqualTo(1));
        });
    }

    [Test]
    public async Task FocusSession_SamePhaseLoggedTwice_IsRejected()
    {
        await _sessions.CreateAsync(CreateSession(null), _userId);
        await _uow.SaveChangesAsync();

        await _sessions.CreateAsync(CreateSession(null), _userId);
        var saved = await _uow.TrySaveChangesAsync();

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(saved.Successful, Is.False);
            Assert.That((await _sessions.GetAllAsync(_userId)).Value, Has.Exactly(1).Items);
        });
    }

    [Test]
    public async Task PomodoroSettings_SecondRowForSameUser_IsRejected()
    {
        await _settings.CreateAsync(new PomodoroSettings(), _userId);
        await _uow.SaveChangesAsync();

        await _settings.CreateAsync(new PomodoroSettings(), _userId);
        var saved = await _uow.TrySaveChangesAsync();

        Assert.That(saved.Successful, Is.False);
    }

    [Test]
    public async Task TimerState_SecondRowForSameUser_IsRejected()
    {
        await _timers.CreateAsync(new TimerState(), _userId);
        await _uow.SaveChangesAsync();

        await _timers.CreateAsync(new TimerState(), _userId);
        var saved = await _uow.TrySaveChangesAsync();

        Assert.That(saved.Successful, Is.False);
    }

    [Test]
    public async Task PlayerState_SecondRowForSameUser_IsRejected()
    {
        await _players.CreateAsync(new PlayerState(), _userId);
        await _uow.SaveChangesAsync();

        await _players.CreateAsync(new PlayerState(), _userId);
        var saved = await _uow.TrySaveChangesAsync();

        Assert.That(saved.Successful, Is.False);
    }

    [Test]
    public async Task TimerState_RoundTripThroughDatabase_KeepsTimes()
    {
        var timer = new TimerState
        {
            Phase = TimerPhase.Focus,
            Status = TimerStatus.Running,
            PhaseStartedAt = Now,
            EndsAt = Now.AddMinutes(25),
            PhaseDurationMs = 1_500_000,
            CycleFocusCount = 2
        };
        var created = (await _timers.CreateAsync(timer, _userId)).Value!;
        await _uow.SaveChangesAsync();
        _context.ChangeTracker.Clear();

        var stored = (await _timers.GetByIdAsync(created.Id, _userId)).Value!;

        Assert.Multiple(() =>
        {
            Assert.That(stored.Status, Is.EqualTo(TimerStatus.Running));
            Assert.That(stored.PhaseStartedAt, Is.EqualTo(Now));
            Assert.That(stored.EndsAt, Is.EqualTo(Now.AddMinutes(25)));
            Assert.That(stored.PhaseDurationMs, Is.EqualTo(1_500_000));
            Assert.That(stored.CycleFocusCount, Is.EqualTo(2));
        });
    }

    private static FocusSession CreateSession(Guid? todoId) => new()
    {
        TodoItemId = todoId,
        Phase = TimerPhase.Focus,
        StartedAt = Now,
        EndedAt = Now.AddMinutes(25),
        Outcome = FocusSessionOutcome.Completed
    };
}
