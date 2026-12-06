using Contracts.Application;
using Domain;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Web.Configuration;
using static Tests.ActionResults;

namespace Tests;

public class PhaseExpiryTests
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
    public async Task ExpireDue_EndedPhase_MovesOnLogsCompletedAndSendsEvent()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromMinutes(25));
        _host.Notifier.Events.Clear();

        var expired = await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();

        var timer = await TimerAsync(_userId);
        var sessions = (await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value!.ToList();
        Assert.Multiple(() =>
        {
            Assert.That(expired, Is.EqualTo(1));
            Assert.That(timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(timer.Status, Is.EqualTo(TimerStatus.Running));
            Assert.That(sessions.Single().Outcome, Is.EqualTo(FocusSessionOutcome.Completed));
            Assert.That(sessions.Single().EndedAt, Is.EqualTo(ApiTestHost.Start.AddMinutes(25)));
            Assert.That(_host.Notifier.Names, Is.EqualTo(new[] { "TimerChanged" }));
            Assert.That(_host.Notifier.Events[0].UserId, Is.EqualTo(_userId));
        });
    }

    [Test]
    public async Task ExpireDue_PhaseNotEnded_ChangesNothing()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromMinutes(25).Subtract(TimeSpan.FromMilliseconds(1)));
        _host.Notifier.Events.Clear();

        var expired = await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(expired, Is.Zero);
            Assert.That((await TimerAsync(_userId)).Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_host.Notifier.Events, Is.Empty);
        });
    }

    [Test]
    public async Task ExpireDue_EveryUsersEndedPhase_IsProcessed()
    {
        var otherUser = Guid.NewGuid();
        await StartFocusAsync(_userId);
        await StartFocusAsync(otherUser);
        _host.Time.Advance(TimeSpan.FromMinutes(30));

        var expired = await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(expired, Is.EqualTo(2));
            Assert.That((await TimerAsync(_userId)).Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That((await TimerAsync(otherUser)).Phase, Is.EqualTo(TimerPhase.ShortBreak));
        });
    }

    [Test]
    public async Task ExpireDue_AfterDowntime_ProcessesOnceWithoutReplayingMissedPhases()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromHours(3));

        await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();
        var secondRun = await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();

        var timer = await TimerAsync(_userId);
        var sessions = (await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value!.ToList();
        Assert.Multiple(() =>
        {
            Assert.That(secondRun, Is.Zero);
            Assert.That(sessions, Has.Count.EqualTo(1));
            Assert.That(timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(timer.CycleFocusCount, Is.EqualTo(1));
            Assert.That(timer.PhaseStartedAt, Is.EqualTo(_host.Time.GetUtcNow()));
            Assert.That(timer.EndsAt, Is.EqualTo(_host.Time.GetUtcNow().AddMinutes(5)));
        });
    }

    [Test]
    public async Task SkipSavedWhileExpiryIsStaged_CreatesOneFocusSession()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromMinutes(25));
        var token = (await TimerAsync(_userId)).ConcurrencyToken;

        // The job stages its expiry with the same steps as ExpireDueAsync, then the command saves first.
        var job = _host.Request(Guid.Empty);
        var due = (await job.Timers.GetExpiredAsync(_host.Time.GetUtcNow(), 10)).Single();
        var session = due.Expire(new PomodoroSettings(), _host.Time).Value!;
        Assert.That((await job.Timers.UpdateAsync(due.Id, due, token, _userId)).Successful, Is.True);
        await job.Sessions.CreateAsync(session, _userId);

        var skipped = await _host.Request(_userId, token).TimerController.Skip();
        var jobSaved = await new DataAccess.DataAccessUow(job.Context).TrySaveChangesAsync();

        var sessions = (await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value!.ToList();
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(skipped), Is.EqualTo(200));
            Assert.That(jobSaved.Successful, Is.False);
            Assert.That(sessions, Has.Count.EqualTo(1));
            Assert.That(sessions[0].Outcome, Is.EqualTo(FocusSessionOutcome.Skipped));
        });
    }

    [Test]
    public async Task ConcurrentExpiryAndSkip_CreateOneFocusSession()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromMinutes(25));
        var token = (await TimerAsync(_userId)).ConcurrencyToken;
        var command = _host.Request(_userId, token);
        var timer = (await command.TimerService.GetForUserAsync(_userId)).Value!.Timer;
        Assert.That(timer.ConcurrencyToken, Is.EqualTo(token));

        var expired = await _host.Request(Guid.Empty).TimerService.ExpireDueAsync();
        var skipped = await command.TimerController.Skip();

        var sessions = (await _host.Request(_userId).Sessions.GetAllAsync(_userId)).Value!.ToList();
        Assert.Multiple(() =>
        {
            Assert.That(expired, Is.EqualTo(1));
            Assert.That(StatusOf(skipped), Is.Not.EqualTo(200));
            Assert.That(sessions, Has.Count.EqualTo(1));
            Assert.That(sessions[0].Outcome, Is.EqualTo(FocusSessionOutcome.Completed));
        });
    }

    [Test]
    public async Task BackgroundService_ProcessesEndedPhaseAtStartupAndSendsEvent()
    {
        await StartFocusAsync(_userId);
        _host.Time.Advance(TimeSpan.FromMinutes(26));
        _host.Notifier.Events.Clear();
        var services = new ServiceCollection()
            .AddScoped<ITimerService>(_ => _host.Request(Guid.Empty).TimerService)
            .BuildServiceProvider();
        using var service = new PhaseExpiryService(services.GetRequiredService<IServiceScopeFactory>(), TimeProvider.System, NullLogger<PhaseExpiryService>.Instance);

        await service.StartAsync(CancellationToken.None);
        var deadline = DateTime.UtcNow.AddSeconds(1);
        while (!_host.Notifier.Names.Contains("TimerChanged") && DateTime.UtcNow < deadline)
        {
            await Task.Delay(20);
        }
        await service.StopAsync(CancellationToken.None);

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(_host.Notifier.Names, Does.Contain("TimerChanged"));
            Assert.That((await TimerAsync(_userId)).Phase, Is.EqualTo(TimerPhase.ShortBreak));
        });
    }

    private async Task StartFocusAsync(Guid userId)
    {
        var state = ValueOf(await _host.Request(userId).StateController.Get());
        var result = await _host.Request(userId, state.Timer.ConcurrencyToken).TimerController.Start();
        Assert.That(StatusOf(result), Is.EqualTo(200));
    }

    private async Task<TimerState> TimerAsync(Guid userId)
    {
        return (await _host.Request(userId).TimerService.GetForUserAsync(userId)).Value!.Timer;
    }
}
