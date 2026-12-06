using Domain;
using DTO.Web;
using static Tests.ActionResults;

namespace Tests;

public class TimerApiTests
{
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
    public async Task Start_ReturnsRunningTimerDto()
    {
        var token = await TimerTokenAsync();

        var result = await _host.Request(_userId, token).TimerController.Start();

        var timer = ValueOf(result);
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(200));
            Assert.That(timer.Phase, Is.EqualTo("Focus"));
            Assert.That(timer.Status, Is.EqualTo("Running"));
            Assert.That(timer.EndsAt, Is.EqualTo(ApiTestHost.Start.AddMinutes(25)));
            Assert.That(timer.RemainingMs, Is.Null);
            Assert.That(timer.DurationMs, Is.EqualTo(1_500_000));
            Assert.That(timer.CycleFocusCount, Is.Zero);
            Assert.That(timer.LongBreakEvery, Is.EqualTo(4));
            Assert.That(timer.ServerTime, Is.EqualTo(ApiTestHost.Start));
            Assert.That(timer.ConcurrencyToken, Is.Not.EqualTo(token));
        });
    }

    [Test]
    public async Task Command_StaleIfMatch_Returns412AndChangesNothing()
    {
        var token = await TimerTokenAsync();

        var result = await _host.Request(_userId, "stale").TimerController.Start();

        var timer = (await _host.Request(_userId).TimerService.GetForUserAsync(_userId)).Value!.Timer;
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(412));
            Assert.That(timer.Status, Is.EqualTo(TimerStatus.Idle));
            Assert.That(timer.ConcurrencyToken, Is.EqualTo(token));
        });
    }

    [Test]
    public async Task Command_WithoutIfMatch_Returns428()
    {
        await TimerTokenAsync();

        var result = await _host.Request(_userId).TimerController.Start();

        Assert.That(StatusOf(result), Is.EqualTo(428));
    }

    [Test]
    public async Task Command_BeforeTimerExists_Returns412SoClientReloads()
    {
        var result = await _host.Request(_userId, "guessed").TimerController.Start();

        Assert.That(StatusOf(result), Is.EqualTo(412));
    }

    [Test]
    public async Task ForbiddenTransition_Returns422()
    {
        var token = await TimerTokenAsync();

        var result = await _host.Request(_userId, token).TimerController.Pause();

        Assert.That(StatusOf(result), Is.EqualTo(422));
    }

    [Test]
    public async Task PauseResumeSkipReset_FollowTheStateMachine()
    {
        var timer = ValueOf(await _host.Request(_userId, await TimerTokenAsync()).TimerController.Start());
        _host.Time.Advance(TimeSpan.FromMinutes(10));

        var paused = ValueOf(await _host.Request(_userId, timer.ConcurrencyToken).TimerController.Pause());
        var resumed = ValueOf(await _host.Request(_userId, paused.ConcurrencyToken).TimerController.Resume());
        var skipped = ValueOf(await _host.Request(_userId, resumed.ConcurrencyToken).TimerController.Skip());
        var reset = ValueOf(await _host.Request(_userId, skipped.ConcurrencyToken).TimerController.Reset());

        Assert.Multiple(() =>
        {
            Assert.That(paused.Status, Is.EqualTo("Paused"));
            Assert.That(paused.RemainingMs, Is.EqualTo(900_000));
            Assert.That(resumed.Status, Is.EqualTo("Running"));
            Assert.That(skipped.Phase, Is.EqualTo("ShortBreak"));
            Assert.That(skipped.Status, Is.EqualTo("Running"));
            Assert.That(skipped.CycleFocusCount, Is.EqualTo(1));
            Assert.That(reset.Phase, Is.EqualTo("Focus"));
            Assert.That(reset.Status, Is.EqualTo("Idle"));
            Assert.That(reset.CycleFocusCount, Is.Zero);
            Assert.That(reset.DurationMs, Is.EqualTo(1_500_000));
        });
    }

    [Test]
    public async Task Skip_StartedPhase_LogsSkippedFocusSessionWithActiveTodo()
    {
        var todo = (await _host.Request(_userId).TodoService.CreateAsync(new TodoItem { Title = "Task" }, _userId)).Value!;
        var timer = ValueOf(await _host.Request(_userId, await TimerTokenAsync()).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = todo.Id }));
        timer = ValueOf(await _host.Request(_userId, timer.ConcurrencyToken).TimerController.Start());
        _host.Time.Advance(TimeSpan.FromMinutes(3));

        await _host.Request(_userId, timer.ConcurrencyToken).TimerController.Skip();

        var sessions = (await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value!.ToList();
        Assert.Multiple(() =>
        {
            Assert.That(sessions, Has.Count.EqualTo(1));
            Assert.That(sessions[0].Outcome, Is.EqualTo(FocusSessionOutcome.Skipped));
            Assert.That(sessions[0].TodoItemId, Is.EqualTo(todo.Id));
            Assert.That(sessions[0].EndedAt, Is.EqualTo(ApiTestHost.Start.AddMinutes(3)));
        });
    }

    [Test]
    public async Task Skip_IdlePhase_LogsNoSession()
    {
        await _host.Request(_userId, await TimerTokenAsync()).TimerController.Skip();

        Assert.That((await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value, Is.Empty);
    }

    [Test]
    public async Task SetActiveTodo_OtherUsersOrDoneTodo_Returns422()
    {
        var foreign = (await _host.Request(Guid.NewGuid()).TodoService.CreateAsync(new TodoItem { Title = "Foreign" }, Guid.NewGuid())).Value!;
        var done = (await _host.Request(_userId).TodoService.CreateAsync(new TodoItem { Title = "Done" }, _userId)).Value!;
        await _host.Request(_userId).TodoService.CompleteAsync(done.Id, _userId);
        var token = await TimerTokenAsync();

        var foreignResult = await _host.Request(_userId, token).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = foreign.Id });
        var doneResult = await _host.Request(_userId, token).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = done.Id });

        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(foreignResult), Is.EqualTo(422));
            Assert.That(StatusOf(doneResult), Is.EqualTo(422));
        });
    }

    [Test]
    public async Task SetActiveTodo_Null_ClearsIt()
    {
        var todo = (await _host.Request(_userId).TodoService.CreateAsync(new TodoItem { Title = "Task" }, _userId)).Value!;
        var timer = ValueOf(await _host.Request(_userId, await TimerTokenAsync()).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = todo.Id }));

        var cleared = ValueOf(await _host.Request(_userId, timer.ConcurrencyToken).TimerController.SetActiveTodo(new ActiveTodoDto()));

        Assert.Multiple(() =>
        {
            Assert.That(timer.ActiveTodoId, Is.EqualTo(todo.Id));
            Assert.That(cleared.ActiveTodoId, Is.Null);
        });
    }

    [Test]
    public async Task SettingsChange_DoesNotAffectRunningPhaseDuration()
    {
        var timer = ValueOf(await _host.Request(_userId, await TimerTokenAsync()).TimerController.Start());
        var settings = ValueOf(await _host.Request(_userId).SettingsController.Get());

        await _host.Request(_userId, settings.ConcurrencyToken).SettingsController.Update(settings with { FocusMinutes = 50 });

        var state = ValueOf(await _host.Request(_userId).StateController.Get());
        Assert.Multiple(() =>
        {
            Assert.That(state.Timer.EndsAt, Is.EqualTo(timer.EndsAt));
            Assert.That(state.Timer.DurationMs, Is.EqualTo(1_500_000));
            Assert.That(state.Settings.FocusMinutes, Is.EqualTo(50));
        });
    }

    private async Task<string> TimerTokenAsync()
    {
        var state = ValueOf(await _host.Request(_userId).StateController.Get());
        return state.Timer.ConcurrencyToken;
    }
}
