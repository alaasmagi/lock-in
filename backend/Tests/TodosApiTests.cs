using Domain;
using DTO.Web;
using static Tests.ActionResults;

namespace Tests;

public class TodosApiTests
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
    public async Task Create_AppendsToEndOfOpenList()
    {
        var first = await CreateAsync("First");
        var second = await CreateAsync("  Second  ");

        Assert.Multiple(() =>
        {
            Assert.That(first.SortOrder, Is.EqualTo(0));
            Assert.That(second.SortOrder, Is.EqualTo(1));
            Assert.That(second.Title, Is.EqualTo("Second"));
            Assert.That(second.IsDone, Is.False);
            Assert.That(second.ConcurrencyToken, Is.Not.Empty);
        });
    }

    [Test]
    public async Task Create_WhitespaceTitle_Returns400()
    {
        var result = await _host.Request(_userId).TodosController.Create(new TodoDto { Title = "   " });

        Assert.That(StatusOf(result), Is.EqualTo(400));
    }

    [Test]
    public async Task GetAll_ReturnsOpenInOrderOrDoneNewestFirst()
    {
        var first = await CreateAsync("First");
        var second = await CreateAsync("Second");
        var third = await CreateAsync("Third");
        await _host.Request(_userId).TodosController.Complete(first.Id);
        _host.Time.Advance(TimeSpan.FromMinutes(1));
        await _host.Request(_userId).TodosController.Complete(third.Id);

        var open = ValueOf(await _host.Request(_userId).TodosController.GetAll());
        var done = ValueOf(await _host.Request(_userId).TodosController.GetAll(done: true));

        Assert.Multiple(() =>
        {
            Assert.That(open.Select(todo => todo.Id), Is.EqualTo(new[] { second.Id }));
            Assert.That(done.Select(todo => todo.Id), Is.EqualTo(new[] { third.Id, first.Id }));
        });
    }

    [Test]
    public async Task GetAll_Done_ReturnsAtMost50()
    {
        for (var i = 0; i < 51; i++)
        {
            var todo = await CreateAsync($"Task {i}");
            await _host.Request(_userId).TodosController.Complete(todo.Id);
        }

        var done = ValueOf(await _host.Request(_userId).TodosController.GetAll(done: true));

        Assert.That(done, Has.Count.EqualTo(50));
    }

    [Test]
    public async Task Update_ChangesEditableFieldsOnly()
    {
        var todo = await CreateAsync("Old");

        var result = await _host.Request(_userId, todo.ConcurrencyToken).TodosController.Update(todo.Id, new TodoDto
        {
            Title = "New",
            Notes = "Notes",
            EstimatedPomodoros = 3,
            IsDone = true,
            SortOrder = 99
        });

        var updated = ValueOf(result);
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(200));
            Assert.That(updated.Title, Is.EqualTo("New"));
            Assert.That(updated.Notes, Is.EqualTo("Notes"));
            Assert.That(updated.EstimatedPomodoros, Is.EqualTo(3));
            Assert.That(updated.IsDone, Is.False);
            Assert.That(updated.SortOrder, Is.EqualTo(0));
            Assert.That(updated.ConcurrencyToken, Is.Not.EqualTo(todo.ConcurrencyToken));
        });
    }

    [Test]
    public async Task Update_StaleIfMatch_Returns412AndChangesNothing()
    {
        var todo = await CreateAsync("Old");

        var result = await _host.Request(_userId, "stale").TodosController.Update(todo.Id, new TodoDto { Title = "New" });

        var stored = (await _host.Request(_userId).Todos.GetByIdAsync(todo.Id, _userId)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(412));
            Assert.That(stored.Title, Is.EqualTo("Old"));
            Assert.That(stored.ConcurrencyToken, Is.EqualTo(todo.ConcurrencyToken));
        });
    }

    [Test]
    public async Task Update_QuotedIfMatch_IsAccepted()
    {
        var todo = await CreateAsync("Old");

        var result = await _host.Request(_userId, $"\"{todo.ConcurrencyToken}\"").TodosController.Update(todo.Id, new TodoDto { Title = "New" });

        Assert.That(StatusOf(result), Is.EqualTo(200));
    }

    [Test]
    public async Task UpdateAndDelete_WithoutIfMatch_Return428()
    {
        var todo = await CreateAsync("Task");

        var updated = await _host.Request(_userId).TodosController.Update(todo.Id, new TodoDto { Title = "New" });
        var deleted = await _host.Request(_userId).TodosController.Delete(todo.Id);

        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(updated), Is.EqualTo(428));
            Assert.That(StatusOf(deleted), Is.EqualTo(428));
        });
    }

    [Test]
    public async Task Delete_StaleIfMatch_Returns412AndKeepsTodo()
    {
        var todo = await CreateAsync("Task");

        var result = await _host.Request(_userId, "stale").TodosController.Delete(todo.Id);

        await Assert.MultipleAsync(async () =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(412));
            Assert.That((await _host.Request(_userId).Todos.GetByIdAsync(todo.Id, _userId)).Successful, Is.True);
        });
    }

    [Test]
    public async Task OtherUsersTodo_Returns404ForEveryOperation()
    {
        var todo = await CreateAsync("Mine");
        var otherUser = Guid.NewGuid();

        var updated = await _host.Request(otherUser, todo.ConcurrencyToken).TodosController.Update(todo.Id, new TodoDto { Title = "Taken" });
        var deleted = await _host.Request(otherUser, todo.ConcurrencyToken).TodosController.Delete(todo.Id);
        var completed = await _host.Request(otherUser).TodosController.Complete(todo.Id);
        var reopened = await _host.Request(otherUser).TodosController.Reopen(todo.Id);
        var listed = ValueOf(await _host.Request(otherUser).TodosController.GetAll());

        var stored = (await _host.Request(_userId).Todos.GetByIdAsync(todo.Id, _userId)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(updated), Is.EqualTo(404));
            Assert.That(StatusOf(deleted), Is.EqualTo(404));
            Assert.That(StatusOf(completed), Is.EqualTo(404));
            Assert.That(StatusOf(reopened), Is.EqualTo(404));
            Assert.That(listed, Is.Empty);
            Assert.That(stored.Title, Is.EqualTo("Mine"));
        });
    }

    [Test]
    public async Task Complete_SetsCompletedAtAndReopenMovesToEnd()
    {
        var first = await CreateAsync("First");
        await CreateAsync("Second");

        var completed = ValueOf(await _host.Request(_userId).TodosController.Complete(first.Id));
        var reopened = ValueOf(await _host.Request(_userId).TodosController.Reopen(first.Id));

        Assert.Multiple(() =>
        {
            Assert.That(completed.IsDone, Is.True);
            Assert.That(completed.CompletedAt, Is.EqualTo(ApiTestHost.Start));
            Assert.That(reopened.IsDone, Is.False);
            Assert.That(reopened.CompletedAt, Is.Null);
            Assert.That(reopened.SortOrder, Is.EqualTo(2));
        });
    }

    [Test]
    public async Task Delete_ActiveTodo_ClearsActiveTodoId()
    {
        var todo = await CreateAsync("Active");
        await SetActiveAsync(todo.Id);

        var result = await _host.Request(_userId, todo.ConcurrencyToken).TodosController.Delete(todo.Id);

        var timer = (await _host.Request(_userId).TimerService.GetForUserAsync(_userId)).Value!.Timer;
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(204));
            Assert.That(timer.ActiveTodoId, Is.Null);
        });
    }

    [Test]
    public async Task Complete_ActiveTodo_ClearsActiveTodoId()
    {
        var todo = await CreateAsync("Active");
        await SetActiveAsync(todo.Id);

        await _host.Request(_userId).TodosController.Complete(todo.Id);

        var timer = (await _host.Request(_userId).TimerService.GetForUserAsync(_userId)).Value!.Timer;
        Assert.That(timer.ActiveTodoId, Is.Null);
    }

    [Test]
    public async Task Complete_OtherTodo_KeepsActiveTodoId()
    {
        var active = await CreateAsync("Active");
        var other = await CreateAsync("Other");
        await SetActiveAsync(active.Id);

        await _host.Request(_userId).TodosController.Complete(other.Id);

        var timer = (await _host.Request(_userId).TimerService.GetForUserAsync(_userId)).Value!.Timer;
        Assert.That(timer.ActiveTodoId, Is.EqualTo(active.Id));
    }

    [Test]
    public async Task Reorder_FullList_AppliesNewOrder()
    {
        var a = await CreateAsync("A");
        var b = await CreateAsync("B");
        var c = await CreateAsync("C");

        var result = await _host.Request(_userId).TodosController.Reorder(new TodoOrderDto { Ids = [c.Id, a.Id, b.Id] });

        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(200));
            Assert.That(ValueOf(result).Select(todo => todo.Id), Is.EqualTo(new[] { c.Id, a.Id, b.Id }));
        });
    }

    [Test]
    public async Task Reorder_MissingId_Returns422()
    {
        var a = await CreateAsync("A");
        await CreateAsync("B");

        var result = await _host.Request(_userId).TodosController.Reorder(new TodoOrderDto { Ids = [a.Id] });

        Assert.That(StatusOf(result), Is.EqualTo(422));
    }

    [Test]
    public async Task Reorder_ForeignId_Returns422AndKeepsOrder()
    {
        var a = await CreateAsync("A");
        var b = await CreateAsync("B");
        var foreign = (await _host.Request(Guid.NewGuid()).TodoService.CreateAsync(new TodoItem { Title = "Foreign" }, Guid.NewGuid())).Value!;

        var result = await _host.Request(_userId).TodosController.Reorder(new TodoOrderDto { Ids = [b.Id, foreign.Id] });

        var open = ValueOf(await _host.Request(_userId).TodosController.GetAll());
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(422));
            Assert.That(open.Select(todo => todo.Id), Is.EqualTo(new[] { a.Id, b.Id }));
        });
    }

    [Test]
    public async Task Reorder_DuplicateId_Returns422()
    {
        var a = await CreateAsync("A");
        await CreateAsync("B");

        var result = await _host.Request(_userId).TodosController.Reorder(new TodoOrderDto { Ids = [a.Id, a.Id] });

        Assert.That(StatusOf(result), Is.EqualTo(422));
    }

    private async Task<TodoDto> CreateAsync(string title)
    {
        var result = await _host.Request(_userId).TodosController.Create(new TodoDto { Title = title });
        Assert.That(StatusOf(result), Is.EqualTo(201));
        return ValueOf(result);
    }

    private async Task SetActiveAsync(Guid todoId)
    {
        var timer = (await _host.Request(_userId).TimerService.GetForUserAsync(_userId)).Value!.Timer;
        var result = await _host.Request(_userId, timer.ConcurrencyToken).TimerController.SetActiveTodo(new ActiveTodoDto { TodoId = todoId });
        Assert.That(StatusOf(result), Is.EqualTo(200));
    }
}
