using Domain;
using DTO.Web;
using DTO.Web.Mappers;

namespace Tests;

public class WebMapperTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    [Test]
    public void TodoDtoMapper_ToDto_KeepsAllFields()
    {
        var todo = new TodoItem
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            Title = "Task",
            Notes = "Notes",
            IsDone = true,
            CompletedAt = Now,
            SortOrder = 3,
            EstimatedPomodoros = 2
        };

        var dto = new TodoDtoMapper().Map(todo)!;

        Assert.That(dto, Is.EqualTo(new TodoDto
        {
            Id = todo.Id,
            ConcurrencyToken = "token",
            Title = "Task",
            Notes = "Notes",
            IsDone = true,
            CompletedAt = Now,
            SortOrder = 3,
            EstimatedPomodoros = 2
        }));
    }

    [Test]
    public void TodoDtoMapper_ToDomain_TakesOnlyEditableFields()
    {
        var todo = new TodoDtoMapper().Map(new TodoDto
        {
            Title = " Task ",
            Notes = "Notes",
            EstimatedPomodoros = 2,
            IsDone = true,
            CompletedAt = Now,
            SortOrder = 9
        })!;

        Assert.Multiple(() =>
        {
            Assert.That(todo.Title, Is.EqualTo("Task"));
            Assert.That(todo.Notes, Is.EqualTo("Notes"));
            Assert.That(todo.EstimatedPomodoros, Is.EqualTo(2));
            Assert.That(todo.IsDone, Is.False);
            Assert.That(todo.CompletedAt, Is.Null);
            Assert.That(todo.SortOrder, Is.Zero);
        });
    }

    [Test]
    public void SettingsDtoMapper_RoundTrip_KeepsValues()
    {
        var mapper = new SettingsDtoMapper();
        var dto = new SettingsDto
        {
            ConcurrencyToken = "token",
            FocusMinutes = 50,
            ShortBreakMinutes = 10,
            LongBreakMinutes = 30,
            LongBreakEvery = 3,
            AutoStartBreaks = false,
            AutoStartFocus = true
        };

        Assert.That(mapper.Map(mapper.Map(dto)), Is.EqualTo(dto));
    }

    [Test]
    public void MusicSourceDtoMapper_RoundTrip_KeepsValues()
    {
        var mapper = new MusicSourceDtoMapper();
        var dto = new MusicSourceDto
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            Title = "Lofi",
            StreamUrl = "https://example.com/lofi",
            IsActive = true,
            SortOrder = 2
        };

        Assert.That(mapper.Map(mapper.Map(dto)), Is.EqualTo(dto));
    }

    [Test]
    public void TimerDtoMapper_Running_UsesStoredPhaseDuration()
    {
        var timer = new TimerState
        {
            Phase = TimerPhase.Focus,
            Status = TimerStatus.Running,
            PhaseStartedAt = Now,
            EndsAt = Now.AddMinutes(25),
            PhaseDurationMs = 1_500_000,
            CycleFocusCount = 2,
            ActiveTodoId = Guid.NewGuid(),
            ConcurrencyToken = "token"
        };
        var settings = new PomodoroSettings { FocusMinutes = 50, LongBreakEvery = 3 };

        var dto = new TimerDtoMapper().Map(new TimerSnapshot(timer, settings, Now))!;

        Assert.That(dto, Is.EqualTo(new TimerDto
        {
            Phase = "Focus",
            Status = "Running",
            EndsAt = Now.AddMinutes(25),
            RemainingMs = null,
            DurationMs = 1_500_000,
            CycleFocusCount = 2,
            LongBreakEvery = 3,
            ActiveTodoId = timer.ActiveTodoId,
            ConcurrencyToken = "token",
            ServerTime = Now
        }));
    }

    [Test]
    public void TimerDtoMapper_Idle_UsesSettingsLengthOfCurrentPhase()
    {
        var timer = new TimerState { Phase = TimerPhase.LongBreak, ConcurrencyToken = "token" };

        var dto = new TimerDtoMapper().Map(new TimerSnapshot(timer, new PomodoroSettings { LongBreakMinutes = 20 }, Now))!;

        Assert.That(dto.DurationMs, Is.EqualTo(1_200_000));
    }

    [Test]
    public void PlayerDtoMapper_ToDto_KeepsAllFields()
    {
        var player = new PlayerState { CurrentSourceId = Guid.NewGuid(), IsPlaying = true, Volume = 70, ConcurrencyToken = "token" };

        var dto = new PlayerDtoMapper().Map(player)!;

        Assert.That(dto, Is.EqualTo(new PlayerDto
        {
            CurrentSourceId = player.CurrentSourceId,
            IsPlaying = true,
            Volume = 70,
            ConcurrencyToken = "token"
        }));
    }
}
