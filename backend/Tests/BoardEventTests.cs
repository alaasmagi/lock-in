using Domain;
using DTO.Web;
using static Tests.ActionResults;

namespace Tests;

public class BoardEventTests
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
    public async Task TodoChanges_SendOpenListToUser()
    {
        var todo = await RecordAsync(async () => ValueOf(await _host.Request(_userId).TodosController.Create(new TodoDto { Title = "Task" })));
        AssertOnly("TodosChanged");
        Assert.That(((IReadOnlyList<TodoItem>)_host.Notifier.Events[0].Payload).Select(t => t.Id), Is.EqualTo(new[] { todo.Id }));

        var updated = await RecordAsync(async () => ValueOf(await _host.Request(_userId, todo.ConcurrencyToken).TodosController.Update(todo.Id, new TodoDto { Title = "New" })));
        AssertOnly("TodosChanged");

        await RecordAsync(() => _host.Request(_userId).TodosController.Reorder(new TodoOrderDto { Ids = [todo.Id] }));
        AssertOnly("TodosChanged");

        await RecordAsync(() => _host.Request(_userId).TodosController.Complete(todo.Id));
        AssertOnly("TodosChanged");
        Assert.That((IReadOnlyList<TodoItem>)_host.Notifier.Events[0].Payload, Is.Empty);

        await RecordAsync(() => _host.Request(_userId).TodosController.Reopen(todo.Id));
        AssertOnly("TodosChanged");

        var reopened = (await _host.Request(_userId).Todos.GetByIdAsync(updated.Id, _userId)).Value!;
        await RecordAsync(() => _host.Request(_userId, reopened.ConcurrencyToken).TodosController.Delete(todo.Id));
        AssertOnly("TodosChanged");
    }

    [Test]
    public async Task DeleteActiveTodo_SendsTodosAndClearedTimer()
    {
        var todo = ValueOf(await _host.Request(_userId).TodosController.Create(new TodoDto { Title = "Task" }));
        var state = ValueOf(await _host.Request(_userId).StateController.Get());
        await _host.Request(_userId, state.Timer.ConcurrencyToken).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = todo.Id });

        await RecordAsync(() => _host.Request(_userId, todo.ConcurrencyToken).TodosController.Delete(todo.Id));

        Assert.Multiple(() =>
        {
            Assert.That(_host.Notifier.Names, Is.EqualTo(new[] { "TodosChanged", "TimerChanged" }));
            Assert.That(((TimerSnapshot)_host.Notifier.Events[1].Payload).Timer.ActiveTodoId, Is.Null);
            Assert.That(_host.Notifier.Events.Select(e => e.UserId), Is.All.EqualTo(_userId));
        });
    }

    [Test]
    public async Task TimerCommands_SendTimerToUser()
    {
        var state = ValueOf(await _host.Request(_userId).StateController.Get());

        var started = await RecordAsync(async () => ValueOf(await _host.Request(_userId, state.Timer.ConcurrencyToken).TimerController.Start()));

        Assert.Multiple(() =>
        {
            AssertOnly("TimerChanged");
            Assert.That(_host.Notifier.Events[0].UserId, Is.EqualTo(_userId));
            Assert.That(((TimerSnapshot)_host.Notifier.Events[0].Payload).Timer.ConcurrencyToken, Is.EqualTo(started.ConcurrencyToken));
        });
    }

    [Test]
    public async Task FailedCommand_SendsNothing()
    {
        await _host.Request(_userId).StateController.Get();

        await RecordAsync(() => _host.Request(_userId, "stale").TimerController.Start());
        Assert.That(_host.Notifier.Events, Is.Empty);

        var state = ValueOf(await _host.Request(_userId).StateController.Get());
        await RecordAsync(() => _host.Request(_userId, state.Timer.ConcurrencyToken).TimerController.Pause());
        Assert.That(_host.Notifier.Events, Is.Empty);
    }

    [Test]
    public async Task SettingsUpdate_SendsSettingsAndTimer()
    {
        var state = ValueOf(await _host.Request(_userId).StateController.Get());

        await RecordAsync(() => _host.Request(_userId, state.Settings.ConcurrencyToken).SettingsController.Update(state.Settings with { LongBreakEvery = 3 }));

        Assert.Multiple(() =>
        {
            Assert.That(_host.Notifier.Names, Is.EqualTo(new[] { "SettingsChanged", "TimerChanged" }));
            Assert.That(((TimerSnapshot)_host.Notifier.Events[1].Payload).Settings.LongBreakEvery, Is.EqualTo(3));
        });
    }

    [Test]
    public async Task PlayerCommand_SendsPlayerToUser()
    {
        var state = ValueOf(await _host.Request(_userId).StateController.Get());

        await RecordAsync(() => _host.Request(_userId, state.Player.ConcurrencyToken).PlayerController.SetVolume(new PlayerVolumeDto { Volume = 70 }));

        Assert.Multiple(() =>
        {
            AssertOnly("PlayerChanged");
            Assert.That(((PlayerState)_host.Notifier.Events[0].Payload).Volume, Is.EqualTo(70));
        });
    }

    [Test]
    public async Task SourceChanges_SendActiveSourcesToEveryoneAndStoppedPlayersToTheirUsers()
    {
        var source = await RecordAsync(async () => (await _host.Request(Guid.Empty).SourceService.CreateAsync(new MusicSource
        {
            Title = "Lofi",
            StreamUrl = "https://example.com/lofi",
            IsActive = true
        })).Value!);
        Assert.Multiple(() =>
        {
            AssertOnly("SourcesChanged");
            Assert.That(_host.Notifier.Events[0].UserId, Is.Null);
        });

        var state = ValueOf(await _host.Request(_userId).StateController.Get());
        var player = ValueOf(await _host.Request(_userId, state.Player.ConcurrencyToken).PlayerController.SelectSource(new PlayerSourceDto { SourceId = source.Id }));
        await _host.Request(_userId, player.ConcurrencyToken).PlayerController.Play();

        await RecordAsync(() => _host.Request(Guid.Empty).SourceService.UpdateAsync(source.Id, new MusicSource
        {
            Id = source.Id,
            Title = source.Title,
            StreamUrl = source.StreamUrl,
            IsActive = false
        }, source.ConcurrencyToken));

        Assert.Multiple(() =>
        {
            Assert.That(_host.Notifier.Names, Is.EqualTo(new[] { "SourcesChanged", "PlayerChanged" }));
            Assert.That((IReadOnlyList<MusicSource>)_host.Notifier.Events[0].Payload, Is.Empty);
            Assert.That(_host.Notifier.Events[1].UserId, Is.EqualTo(_userId));
            Assert.That(((PlayerState)_host.Notifier.Events[1].Payload).IsPlaying, Is.False);
        });
    }

    // Clears earlier events, so each check sees only what the action sent.
    private async Task<T> RecordAsync<T>(Func<Task<T>> action)
    {
        _host.Notifier.Events.Clear();
        return await action();
    }

    private void AssertOnly(string eventName)
    {
        Assert.That(_host.Notifier.Names, Is.EqualTo(new[] { eventName }));
    }
}
