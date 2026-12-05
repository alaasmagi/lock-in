using Base.Contracts.DTO;
using Domain;
using DTO.DataAccess;
using DTO.DataAccess.Mappers;

namespace Tests;

public class EntityMapperTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    [Test]
    public void TodoItemEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new TodoItemEntityMapper(), new TodoItem
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            UserId = Guid.NewGuid(),
            Title = "Write report",
            Notes = "Section 2",
            IsDone = true,
            CompletedAt = Now,
            SortOrder = 3,
            EstimatedPomodoros = 4
        });
    }

    [Test]
    public void PomodoroSettingsEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new PomodoroSettingsEntityMapper(), new PomodoroSettings
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            UserId = Guid.NewGuid(),
            FocusMinutes = 50,
            ShortBreakMinutes = 10,
            LongBreakMinutes = 30,
            LongBreakEvery = 3,
            AutoStartBreaks = false,
            AutoStartFocus = true
        });
    }

    [Test]
    public void TimerStateEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new TimerStateEntityMapper(), new TimerState
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            UserId = Guid.NewGuid(),
            Phase = TimerPhase.LongBreak,
            Status = TimerStatus.Paused,
            PhaseStartedAt = Now,
            EndsAt = Now.AddMinutes(15),
            RemainingMs = 1234,
            PhaseDurationMs = 900_000,
            CycleFocusCount = 4,
            ActiveTodoId = Guid.NewGuid()
        });
    }

    [Test]
    public void PlayerStateEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new PlayerStateEntityMapper(), new PlayerState
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            UserId = Guid.NewGuid(),
            CurrentSourceId = Guid.NewGuid(),
            IsPlaying = true,
            Volume = 80
        });
    }

    [Test]
    public void MusicSourceEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new MusicSourceEntityMapper(), new MusicSource
        {
            Id = Guid.NewGuid(),
            ConcurrencyToken = "token",
            Title = "Lofi",
            StreamUrl = "https://stream.example.com/lofi",
            IsActive = true,
            SortOrder = 2
        });
    }

    [Test]
    public void FocusSessionEntityMapper_RoundTrip_KeepsValues()
    {
        AssertRoundTrip(new FocusSessionEntityMapper(), new FocusSession
        {
            Id = Guid.NewGuid(),
            UserId = Guid.NewGuid(),
            TodoItemId = Guid.NewGuid(),
            Phase = TimerPhase.ShortBreak,
            StartedAt = Now,
            EndedAt = Now.AddMinutes(25),
            Outcome = FocusSessionOutcome.Skipped
        });
    }

    [Test]
    public void EntityMappers_Null_ReturnNull()
    {
        Assert.Multiple(() =>
        {
            Assert.That(new TodoItemEntityMapper().Map((TodoItemEntity?)null), Is.Null);
            Assert.That(new TodoItemEntityMapper().Map((TodoItem?)null), Is.Null);
            Assert.That(new PomodoroSettingsEntityMapper().Map((PomodoroSettingsEntity?)null), Is.Null);
            Assert.That(new TimerStateEntityMapper().Map((TimerStateEntity?)null), Is.Null);
            Assert.That(new PlayerStateEntityMapper().Map((PlayerStateEntity?)null), Is.Null);
            Assert.That(new MusicSourceEntityMapper().Map((MusicSourceEntity?)null), Is.Null);
            Assert.That(new FocusSessionEntityMapper().Map((FocusSessionEntity?)null), Is.Null);
        });
    }

    // Every domain property must survive the round trip, so a field missing from a mapper fails here.
    private static void AssertRoundTrip<TDomain, TEntity>(IMapper<TDomain, TEntity> mapper, TDomain source)
        where TDomain : class
        where TEntity : class
    {
        var result = mapper.Map(mapper.Map(source));

        Assert.That(result, Is.Not.Null);
        Assert.Multiple(() =>
        {
            foreach (var property in typeof(TDomain).GetProperties())
            {
                Assert.That(property.GetValue(result), Is.EqualTo(property.GetValue(source)), property.Name);
            }
        });
    }
}
