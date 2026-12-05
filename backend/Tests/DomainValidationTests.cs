using Domain;

namespace Tests;

public class DomainValidationTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 25, 12, 0, 0, TimeSpan.Zero);

    [Test]
    public void TodoItem_Title_IsTrimmed()
    {
        var todo = new TodoItem { Title = "  Write report  " };

        Assert.That(todo.Title, Is.EqualTo("Write report"));
    }

    [Test]
    public void TodoItem_ValidOpenAndDone_Pass()
    {
        Assert.Multiple(() =>
        {
            Assert.That(new TodoItem { Title = "Open", EstimatedPomodoros = 20 }.Validate().Successful, Is.True);
            Assert.That(new TodoItem { Title = "Done", IsDone = true, CompletedAt = Now, EstimatedPomodoros = 1 }.Validate().Successful, Is.True);
        });
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void TodoItem_EmptyTitle_Fails(string? title)
    {
        AssertFails(new TodoItem { Title = title! }.Validate());
    }

    [Test]
    public void TodoItem_TooLongTitle_Fails()
    {
        AssertFails(new TodoItem { Title = new string('a', 201) }.Validate());
    }

    [Test]
    public void TodoItem_TooLongNotes_Fails()
    {
        AssertFails(new TodoItem { Title = "Task", Notes = new string('a', 2001) }.Validate());
    }

    [TestCase(0)]
    [TestCase(21)]
    public void TodoItem_EstimatedPomodorosOutOfRange_Fails(int estimate)
    {
        AssertFails(new TodoItem { Title = "Task", EstimatedPomodoros = estimate }.Validate());
    }

    [Test]
    public void TodoItem_CompletedAtWithoutDone_Fails()
    {
        AssertFails(new TodoItem { Title = "Task", CompletedAt = Now }.Validate());
    }

    [Test]
    public void TodoItem_DoneWithoutCompletedAt_Fails()
    {
        AssertFails(new TodoItem { Title = "Task", IsDone = true }.Validate());
    }

    [Test]
    public void PomodoroSettings_Defaults_MatchSpecAndPass()
    {
        var settings = new PomodoroSettings();

        Assert.Multiple(() =>
        {
            Assert.That(settings.FocusMinutes, Is.EqualTo(25));
            Assert.That(settings.ShortBreakMinutes, Is.EqualTo(5));
            Assert.That(settings.LongBreakMinutes, Is.EqualTo(15));
            Assert.That(settings.LongBreakEvery, Is.EqualTo(4));
            Assert.That(settings.AutoStartBreaks, Is.True);
            Assert.That(settings.AutoStartFocus, Is.False);
            Assert.That(settings.Validate().Successful, Is.True);
        });
    }

    [Test]
    public void PomodoroSettings_BoundaryValues_Pass()
    {
        Assert.Multiple(() =>
        {
            Assert.That(new PomodoroSettings { FocusMinutes = 1, ShortBreakMinutes = 1, LongBreakMinutes = 1, LongBreakEvery = 2 }.Validate().Successful, Is.True);
            Assert.That(new PomodoroSettings { FocusMinutes = 120, ShortBreakMinutes = 60, LongBreakMinutes = 60, LongBreakEvery = 10 }.Validate().Successful, Is.True);
        });
    }

    [TestCase(0, 5, 15, 4)]
    [TestCase(121, 5, 15, 4)]
    [TestCase(25, 0, 15, 4)]
    [TestCase(25, 61, 15, 4)]
    [TestCase(25, 5, 0, 4)]
    [TestCase(25, 5, 61, 4)]
    [TestCase(25, 5, 15, 1)]
    [TestCase(25, 5, 15, 11)]
    public void PomodoroSettings_OutOfRange_Fails(int focus, int shortBreak, int longBreak, int every)
    {
        var settings = new PomodoroSettings
        {
            FocusMinutes = focus,
            ShortBreakMinutes = shortBreak,
            LongBreakMinutes = longBreak,
            LongBreakEvery = every
        };

        AssertFails(settings.Validate());
    }

    [Test]
    public void PlayerState_Defaults_AreStoppedAtHalfVolume()
    {
        var player = new PlayerState();

        Assert.Multiple(() =>
        {
            Assert.That(player.Volume, Is.EqualTo(50));
            Assert.That(player.IsPlaying, Is.False);
            Assert.That(player.CurrentSourceId, Is.Null);
            Assert.That(player.Validate().Successful, Is.True);
        });
    }

    [TestCase(-1)]
    [TestCase(101)]
    public void PlayerState_VolumeOutOfRange_Fails(int volume)
    {
        AssertFails(new PlayerState { Volume = volume }.Validate());
    }

    [Test]
    public void PlayerState_PlayingWithoutSource_Fails()
    {
        AssertFails(new PlayerState { IsPlaying = true }.Validate());
    }

    [Test]
    public void PlayerState_PlayingWithSource_Passes()
    {
        Assert.That(new PlayerState { IsPlaying = true, CurrentSourceId = Guid.NewGuid(), Volume = 100 }.Validate().Successful, Is.True);
    }

    [Test]
    public void MusicSource_ValidHttpsStream_PassesAndIsTrimmed()
    {
        var source = new MusicSource { Title = " Lofi ", StreamUrl = " https://stream.example.com/lofi " };

        Assert.Multiple(() =>
        {
            Assert.That(source.Validate().Successful, Is.True);
            Assert.That(source.Title, Is.EqualTo("Lofi"));
            Assert.That(source.StreamUrl, Is.EqualTo("https://stream.example.com/lofi"));
        });
    }

    [TestCase("http://stream.example.com/lofi")]
    [TestCase("ftp://stream.example.com/lofi")]
    [TestCase("stream.example.com/lofi")]
    [TestCase("")]
    public void MusicSource_NonHttpsStream_Fails(string streamUrl)
    {
        AssertFails(new MusicSource { Title = "Lofi", StreamUrl = streamUrl }.Validate());
    }

    [Test]
    public void MusicSource_TooLongStreamUrl_Fails()
    {
        AssertFails(new MusicSource { Title = "Lofi", StreamUrl = "https://example.com/" + new string('a', 481) }.Validate());
    }

    [TestCase("")]
    [TestCase("  ")]
    public void MusicSource_EmptyTitle_Fails(string title)
    {
        AssertFails(new MusicSource { Title = title, StreamUrl = "https://example.com" }.Validate());
    }

    [Test]
    public void MusicSource_TooLongTitle_Fails()
    {
        AssertFails(new MusicSource { Title = new string('a', 101), StreamUrl = "https://example.com" }.Validate());
    }

    [Test]
    public void FocusSession_EndBeforeStart_Fails()
    {
        AssertFails(new FocusSession { StartedAt = Now, EndedAt = Now.AddSeconds(-1) }.Validate());
    }

    [Test]
    public void FocusSession_NonUtcTime_Fails()
    {
        AssertFails(new FocusSession { StartedAt = Now, EndedAt = Now.ToOffset(TimeSpan.FromHours(2)) }.Validate());
    }

    [Test]
    public void FocusSession_Valid_Passes()
    {
        Assert.That(new FocusSession { StartedAt = Now, EndedAt = Now.AddMinutes(25) }.Validate().Successful, Is.True);
    }

    private static void AssertFails<T>(Base.Contracts.DTO.IMethodResponse<T> result)
    {
        Assert.Multiple(() =>
        {
            Assert.That(result.Successful, Is.False);
            Assert.That(result.Error?.Code, Is.EqualTo(DomainValidation.ValidationFailedCode));
        });
    }
}
