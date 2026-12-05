using Domain;

namespace Tests;

public class TimerStateTests
{
    private static readonly DateTimeOffset Start = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    private FakeTimeProvider _time = default!;
    private PomodoroSettings _settings = default!;
    private TimerState _timer = default!;

    [SetUp]
    public void SetUp()
    {
        _time = new FakeTimeProvider(Start);
        _settings = new PomodoroSettings();
        _timer = new TimerState { UserId = Guid.NewGuid() };
    }

    [Test]
    public void New_IsIdleFocusWithEmptyCycle()
    {
        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Idle));
            Assert.That(_timer.CycleFocusCount, Is.Zero);
            AssertIdleTimes(_timer);
        });
    }

    [Test]
    public void Start_FromIdle_RunsForPhaseLength()
    {
        var result = _timer.Start(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Running));
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.PhaseStartedAt, Is.EqualTo(Start));
            Assert.That(_timer.EndsAt, Is.EqualTo(Start.AddMinutes(25)));
            Assert.That(_timer.RemainingMs, Is.Null);
            Assert.That(_timer.PhaseDurationMs, Is.EqualTo(25 * 60_000));
        });
    }

    [TestCase(TimerPhase.ShortBreak, 5)]
    [TestCase(TimerPhase.LongBreak, 15)]
    public void Start_BreakPhase_UsesBreakLength(TimerPhase phase, int minutes)
    {
        _timer.Phase = phase;

        _timer.Start(_settings, _time);

        Assert.That(_timer.EndsAt, Is.EqualTo(Start.AddMinutes(minutes)));
    }

    [Test]
    public void Start_FromRunning_Fails()
    {
        _timer.Start(_settings, _time);
        var endsAt = _timer.EndsAt;

        var result = _timer.Start(_settings, _time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.EndsAt, Is.EqualTo(endsAt));
    }

    [Test]
    public void Start_FromPaused_Fails()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(1));

        var result = _timer.Start(_settings, _time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Paused));
    }

    [Test]
    public void Pause_FromRunning_StoresRemainingTime()
    {
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMinutes(10));

        var result = _timer.Pause(_time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Paused));
            Assert.That(_timer.RemainingMs, Is.EqualTo((long)TimeSpan.FromMinutes(15).TotalMilliseconds));
            Assert.That(_timer.EndsAt, Is.Null);
            Assert.That(_timer.PhaseStartedAt, Is.EqualTo(Start));
        });
    }

    [Test]
    public void Pause_FromIdle_Fails()
    {
        var result = _timer.Pause(_time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Idle));
    }

    [Test]
    public void Pause_FromPaused_Fails()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(1));
        var remaining = _timer.RemainingMs;

        var result = _timer.Pause(_time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.RemainingMs, Is.EqualTo(remaining));
    }

    [Test]
    public void Pause_AfterEndsAt_FailsBecausePhaseHasExpired()
    {
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMinutes(25));

        var result = _timer.Pause(_time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Running));
    }

    [Test]
    public void Resume_FromPaused_RunsForRemainingTime()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(10));
        _time.Advance(TimeSpan.FromMinutes(3));

        var result = _timer.Resume(_time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Running));
            Assert.That(_timer.EndsAt, Is.EqualTo(_time.GetUtcNow().AddMinutes(15)));
            Assert.That(_timer.RemainingMs, Is.Null);
            Assert.That(_timer.PhaseStartedAt, Is.EqualTo(Start));
        });
    }

    [Test]
    public void PauseAndResume_KeepRemainingTimeToTheMillisecond()
    {
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMilliseconds(61_234));
        _timer.Pause(_time);
        _time.Advance(TimeSpan.FromHours(2));

        _timer.Resume(_time);

        Assert.That(_timer.EndsAt - _time.GetUtcNow(), Is.EqualTo(TimeSpan.FromMilliseconds(25 * 60_000 - 61_234)));
    }

    [Test]
    public void Resume_FromIdle_Fails()
    {
        var result = _timer.Resume(_time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Idle));
    }

    [Test]
    public void Resume_FromRunning_Fails()
    {
        _timer.Start(_settings, _time);
        var endsAt = _timer.EndsAt;

        var result = _timer.Resume(_time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.EndsAt, Is.EqualTo(endsAt));
    }

    [Test]
    public void Skip_RunningFocus_LogsSkippedSessionAndMovesToShortBreak()
    {
        var todoId = Guid.NewGuid();
        _timer.ActiveTodoId = todoId;
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMinutes(7));

        var result = _timer.Skip(_settings, _time);

        var session = result.Value!;
        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(session.Outcome, Is.EqualTo(FocusSessionOutcome.Skipped));
            Assert.That(session.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(session.StartedAt, Is.EqualTo(Start));
            Assert.That(session.EndedAt, Is.EqualTo(Start.AddMinutes(7)));
            Assert.That(session.TodoItemId, Is.EqualTo(todoId));
            Assert.That(session.UserId, Is.EqualTo(_timer.UserId));
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(1));
            Assert.That(_timer.ActiveTodoId, Is.EqualTo(todoId));
        });
    }

    [Test]
    public void Skip_PausedPhase_LogsSkippedSession()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(4));
        _time.Advance(TimeSpan.FromMinutes(1));

        var result = _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Value?.Outcome, Is.EqualTo(FocusSessionOutcome.Skipped));
            Assert.That(result.Value?.EndedAt, Is.EqualTo(Start.AddMinutes(5)));
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
        });
    }

    [Test]
    public void Skip_IdlePhase_MovesOnWithoutSession()
    {
        var result = _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(result.Value, Is.Null);
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(1));
        });
    }

    [TestCase(0)]
    [TestCase(2)]
    public void Skip_ShortBreak_KeepsCycleFocusCountAndMovesToFocus(int count)
    {
        _timer.Phase = TimerPhase.ShortBreak;
        _timer.CycleFocusCount = count;
        _timer.Start(_settings, _time);

        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(count));
        });
    }

    [Test]
    public void Skip_LongBreak_MovesToFocusAndResetsCycle()
    {
        _timer.Phase = TimerPhase.LongBreak;
        _timer.CycleFocusCount = 4;

        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.CycleFocusCount, Is.Zero);
        });
    }

    [Test]
    public void Expire_RunningPhaseAtEndsAt_LogsCompletedSessionEndingAtEndsAt()
    {
        var todoId = Guid.NewGuid();
        _timer.ActiveTodoId = todoId;
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMinutes(25).Add(TimeSpan.FromMilliseconds(400)));

        var result = _timer.Expire(_settings, _time);

        var session = result.Value!;
        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.True);
            Assert.That(session.Outcome, Is.EqualTo(FocusSessionOutcome.Completed));
            Assert.That(session.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(session.StartedAt, Is.EqualTo(Start));
            Assert.That(session.EndedAt, Is.EqualTo(Start.AddMinutes(25)));
            Assert.That(session.TodoItemId, Is.EqualTo(todoId));
            Assert.That(session.UserId, Is.EqualTo(_timer.UserId));
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(1));
        });
    }

    [Test]
    public void Expire_BeforeEndsAt_Fails()
    {
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromMinutes(25).Subtract(TimeSpan.FromMilliseconds(1)));

        var result = _timer.Expire(_settings, _time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
    }

    [Test]
    public void Expire_Idle_Fails()
    {
        var result = _timer.Expire(_settings, _time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
    }

    [Test]
    public void Expire_Paused_Fails()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(1));
        _time.Advance(TimeSpan.FromHours(1));

        var result = _timer.Expire(_settings, _time);

        AssertInvalidTransition(result.Successful, result.Error?.Code);
        Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Paused));
    }

    [Test]
    public void Expire_LongAfterEndsAt_StartsNextPhaseFromNowWithoutReplayingMissedPhases()
    {
        _settings.AutoStartBreaks = true;
        _timer.Start(_settings, _time);
        _time.Advance(TimeSpan.FromHours(3));

        var result = _timer.Expire(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(result.Value?.EndedAt, Is.EqualTo(Start.AddMinutes(25)));
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(1));
            Assert.That(_timer.PhaseStartedAt, Is.EqualTo(_time.GetUtcNow()));
            Assert.That(_timer.EndsAt, Is.EqualTo(_time.GetUtcNow().AddMinutes(5)));
        });
    }

    [Test]
    public void FullCycle_LongBreakAfterLongBreakEveryFocusesThenCycleResets()
    {
        _settings.LongBreakEvery = 3;
        _settings.AutoStartBreaks = true;
        _settings.AutoStartFocus = true;
        _timer.Start(_settings, _time);

        var phases = new List<TimerPhase>();
        var counts = new List<int>();
        for (var i = 0; i < 7; i++)
        {
            _time.SetUtcNow(_timer.EndsAt!.Value);
            _timer.Expire(_settings, _time);
            phases.Add(_timer.Phase);
            counts.Add(_timer.CycleFocusCount);
        }

        Assert.Multiple(() =>
        {
            Assert.That(phases, Is.EqualTo(new[]
            {
                TimerPhase.ShortBreak, TimerPhase.Focus,
                TimerPhase.ShortBreak, TimerPhase.Focus,
                TimerPhase.LongBreak, TimerPhase.Focus,
                TimerPhase.ShortBreak
            }));
            Assert.That(counts, Is.EqualTo(new[] { 1, 1, 2, 2, 3, 0, 1 }));
        });
    }

    [Test]
    public void Skip_LongBreakEveryFocus_MovesToLongBreak()
    {
        _timer.CycleFocusCount = 3;

        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.LongBreak));
            Assert.That(_timer.CycleFocusCount, Is.EqualTo(4));
        });
    }

    [Test]
    public void NextPhase_CycleCountAboveLoweredLongBreakEvery_StillMovesToLongBreak()
    {
        _timer.CycleFocusCount = 3;
        _settings.LongBreakEvery = 2;

        _timer.Skip(_settings, _time);

        Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.LongBreak));
    }

    [TestCase(true, TimerStatus.Running)]
    [TestCase(false, TimerStatus.Idle)]
    public void NextPhase_Break_StartsAccordingToAutoStartBreaks(bool autoStartBreaks, TimerStatus expected)
    {
        _settings.AutoStartBreaks = autoStartBreaks;
        _settings.AutoStartFocus = !autoStartBreaks;
        _timer.Start(_settings, _time);

        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.ShortBreak));
            Assert.That(_timer.Status, Is.EqualTo(expected));
            if (expected == TimerStatus.Running)
            {
                Assert.That(_timer.PhaseStartedAt, Is.EqualTo(Start));
                Assert.That(_timer.EndsAt, Is.EqualTo(Start.AddMinutes(5)));
                Assert.That(_timer.RemainingMs, Is.Null);
            }
            else
            {
                AssertIdleTimes(_timer);
            }
        });
    }

    [TestCase(true, TimerStatus.Running)]
    [TestCase(false, TimerStatus.Idle)]
    public void NextPhase_Focus_StartsAccordingToAutoStartFocus(bool autoStartFocus, TimerStatus expected)
    {
        _settings.AutoStartFocus = autoStartFocus;
        _settings.AutoStartBreaks = !autoStartFocus;
        _timer.Phase = TimerPhase.ShortBreak;
        _timer.Start(_settings, _time);

        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.Status, Is.EqualTo(expected));
            Assert.That(_timer.EndsAt, expected == TimerStatus.Running ? Is.EqualTo(Start.AddMinutes(25)) : Is.Null);
        });
    }

    [Test]
    public void SettingsChange_DoesNotAffectRunningPhase()
    {
        _timer.Start(_settings, _time);
        var endsAt = _timer.EndsAt;

        _settings.FocusMinutes = 50;
        _time.Advance(TimeSpan.FromMinutes(24));
        _timer.Pause(_time);
        _timer.Resume(_time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.EndsAt, Is.EqualTo(endsAt));
            Assert.That(_timer.PhaseDurationMs, Is.EqualTo(25 * 60_000));
            Assert.That(_timer.Expire(_settings, _time).Successful, Is.False);
        });
    }

    [Test]
    public void SettingsChange_AppliesFromNextPhase()
    {
        _settings.AutoStartBreaks = true;
        _timer.Start(_settings, _time);

        _settings.ShortBreakMinutes = 10;
        _timer.Skip(_settings, _time);

        Assert.Multiple(() =>
        {
            Assert.That(_timer.EndsAt, Is.EqualTo(Start.AddMinutes(10)));
            Assert.That(_timer.PhaseDurationMs, Is.EqualTo(10 * 60_000));
        });
    }

    [Test]
    public void Validate_StatesProducedByTransitions_AreValid()
    {
        var results = new List<bool> { _timer.Validate().Successful };
        _timer.Start(_settings, _time);
        results.Add(_timer.Validate().Successful);
        _time.Advance(TimeSpan.FromMinutes(1));
        _timer.Pause(_time);
        results.Add(_timer.Validate().Successful);
        _timer.Resume(_time);
        results.Add(_timer.Validate().Successful);
        _timer.Skip(_settings, _time);
        results.Add(_timer.Validate().Successful);
        _timer.Reset();
        results.Add(_timer.Validate().Successful);

        Assert.That(results, Is.All.True);
    }

    [Test]
    public void Validate_RunningWithoutEndsAt_Fails()
    {
        _timer.Start(_settings, _time);
        _timer.EndsAt = null;

        AssertValidationFails(_timer);
    }

    [Test]
    public void Validate_RunningWithRemainingMs_Fails()
    {
        _timer.Start(_settings, _time);
        _timer.RemainingMs = 1000;

        AssertValidationFails(_timer);
    }

    [TestCase(0L)]
    [TestCase(-1L)]
    [TestCase(null)]
    public void Validate_PausedWithoutPositiveRemainingMs_Fails(long? remainingMs)
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(1));
        _timer.RemainingMs = remainingMs;

        AssertValidationFails(_timer);
    }

    [Test]
    public void Validate_PausedWithEndsAt_Fails()
    {
        StartAndPauseAfter(TimeSpan.FromMinutes(1));
        _timer.EndsAt = Start;

        AssertValidationFails(_timer);
    }

    [Test]
    public void Validate_IdleWithTimes_Fails()
    {
        _timer.EndsAt = Start;

        AssertValidationFails(_timer);
    }

    [Test]
    public void Validate_NegativeCycleFocusCount_Fails()
    {
        _timer.CycleFocusCount = -1;

        AssertValidationFails(_timer);
    }

    [Test]
    public void Validate_NonUtcTime_Fails()
    {
        _timer.Start(_settings, _time);
        _timer.EndsAt = new DateTimeOffset(2026, 11, 25, 14, 25, 0, TimeSpan.FromHours(2));

        AssertValidationFails(_timer);
    }

    [TestCase(TimerStatus.Idle)]
    [TestCase(TimerStatus.Running)]
    [TestCase(TimerStatus.Paused)]
    public void Reset_FromAnyStatus_ReturnsToIdleFocusWithEmptyCycle(TimerStatus status)
    {
        var todoId = Guid.NewGuid();
        _timer.ActiveTodoId = todoId;
        _timer.Phase = TimerPhase.ShortBreak;
        _timer.CycleFocusCount = 2;
        if (status != TimerStatus.Idle)
        {
            _timer.Start(_settings, _time);
        }
        if (status == TimerStatus.Paused)
        {
            _time.Advance(TimeSpan.FromMinutes(1));
            _timer.Pause(_time);
        }

        _timer.Reset();

        Assert.Multiple(() =>
        {
            Assert.That(_timer.Phase, Is.EqualTo(TimerPhase.Focus));
            Assert.That(_timer.Status, Is.EqualTo(TimerStatus.Idle));
            Assert.That(_timer.CycleFocusCount, Is.Zero);
            Assert.That(_timer.ActiveTodoId, Is.EqualTo(todoId));
            AssertIdleTimes(_timer);
        });
    }

    private void StartAndPauseAfter(TimeSpan elapsed)
    {
        _timer.Start(_settings, _time);
        _time.Advance(elapsed);
        _timer.Pause(_time);
    }

    private static void AssertIdleTimes(TimerState timer)
    {
        Assert.That(timer.PhaseStartedAt, Is.Null);
        Assert.That(timer.EndsAt, Is.Null);
        Assert.That(timer.RemainingMs, Is.Null);
        Assert.That(timer.PhaseDurationMs, Is.Null);
    }

    private static void AssertValidationFails(TimerState timer)
    {
        Assert.That(timer.Validate().Error?.Code, Is.EqualTo(DomainValidation.ValidationFailedCode));
    }

    private static void AssertInvalidTransition(bool successful, string? errorCode)
    {
        Assert.Multiple(() =>
        {
            Assert.That(successful, Is.False);
            Assert.That(errorCode, Is.EqualTo(TimerState.InvalidTransitionCode));
        });
    }

    private class FakeTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        private DateTimeOffset _utcNow = utcNow;

        public override DateTimeOffset GetUtcNow() => _utcNow;

        public void Advance(TimeSpan delta) => _utcNow += delta;

        public void SetUtcNow(DateTimeOffset value) => _utcNow = value;
    }
}
