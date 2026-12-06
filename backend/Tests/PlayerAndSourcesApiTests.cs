using Domain;
using DTO.Web;
using static Tests.ActionResults;

namespace Tests;

public class PlayerAndSourcesApiTests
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
    public async Task SelectSourceAndPlay_ReturnsPlayingPlayer()
    {
        var source = await CreateSourceAsync("Lofi", isActive: true);
        var player = ValueOf(await _host.Request(_userId, await PlayerTokenAsync(_userId)).PlayerController.SelectSource(new PlayerSourceDto { SourceId = source.Id }));

        var playing = ValueOf(await _host.Request(_userId, player.ConcurrencyToken).PlayerController.Play());

        Assert.Multiple(() =>
        {
            Assert.That(playing.CurrentSourceId, Is.EqualTo(source.Id));
            Assert.That(playing.IsPlaying, Is.True);
            Assert.That(playing.Volume, Is.EqualTo(50));
        });
    }

    [Test]
    public async Task Play_WithoutSource_Returns422()
    {
        var result = await _host.Request(_userId, await PlayerTokenAsync(_userId)).PlayerController.Play();

        Assert.That(StatusOf(result), Is.EqualTo(422));
    }

    [Test]
    public async Task SelectSource_InactiveOrMissing_Returns422()
    {
        var inactive = await CreateSourceAsync("Hidden", isActive: false);
        var token = await PlayerTokenAsync(_userId);

        var inactiveResult = await _host.Request(_userId, token).PlayerController.SelectSource(new PlayerSourceDto { SourceId = inactive.Id });
        var missingResult = await _host.Request(_userId, token).PlayerController.SelectSource(new PlayerSourceDto { SourceId = Guid.NewGuid() });

        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(inactiveResult), Is.EqualTo(422));
            Assert.That(StatusOf(missingResult), Is.EqualTo(422));
        });
    }

    [Test]
    public async Task Command_StaleIfMatch_Returns412AndChangesNothing()
    {
        var token = await PlayerTokenAsync(_userId);

        var result = await _host.Request(_userId, "stale").PlayerController.SetVolume(new PlayerVolumeDto { Volume = 90 });

        var player = (await _host.Request(_userId).PlayerService.GetForUserAsync(_userId)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(StatusOf(result), Is.EqualTo(412));
            Assert.That(player.Volume, Is.EqualTo(50));
            Assert.That(player.ConcurrencyToken, Is.EqualTo(token));
        });
    }

    [Test]
    public async Task SetVolumeAndPause_UpdatePlayer()
    {
        var source = await CreateSourceAsync("Lofi", isActive: true);
        var player = ValueOf(await _host.Request(_userId, await PlayerTokenAsync(_userId)).PlayerController.SelectSource(new PlayerSourceDto { SourceId = source.Id }));
        player = ValueOf(await _host.Request(_userId, player.ConcurrencyToken).PlayerController.Play());
        player = ValueOf(await _host.Request(_userId, player.ConcurrencyToken).PlayerController.SetVolume(new PlayerVolumeDto { Volume = 80 }));

        var paused = ValueOf(await _host.Request(_userId, player.ConcurrencyToken).PlayerController.Pause());

        Assert.Multiple(() =>
        {
            Assert.That(paused.Volume, Is.EqualTo(80));
            Assert.That(paused.IsPlaying, Is.False);
            Assert.That(paused.CurrentSourceId, Is.EqualTo(source.Id));
        });
    }

    [Test]
    public async Task DeactivateSource_StopsEveryPlayerUsingIt()
    {
        var source = await CreateSourceAsync("Lofi", isActive: true);
        var other = await CreateSourceAsync("Jazz", isActive: true);
        var otherUser = Guid.NewGuid();
        var thirdUser = Guid.NewGuid();
        await PlayAsync(_userId, source.Id);
        await PlayAsync(otherUser, source.Id);
        await PlayAsync(thirdUser, other.Id);

        var updated = await _host.Request(Guid.Empty).SourceService.UpdateAsync(source.Id, Copy(source, isActive: false), source.ConcurrencyToken);

        Assert.That(updated.Successful, Is.True);
        await Assert.MultipleAsync(async () =>
        {
            foreach (var user in new[] { _userId, otherUser })
            {
                var player = (await _host.Request(user).PlayerService.GetForUserAsync(user)).Value!;
                Assert.That(player.CurrentSourceId, Is.Null);
                Assert.That(player.IsPlaying, Is.False);
            }

            var untouched = (await _host.Request(thirdUser).PlayerService.GetForUserAsync(thirdUser)).Value!;
            Assert.That(untouched.IsPlaying, Is.True);
        });
    }

    [Test]
    public async Task RemoveSource_StopsPlayersUsingIt()
    {
        var source = await CreateSourceAsync("Lofi", isActive: true);
        await PlayAsync(_userId, source.Id);

        var removed = await _host.Request(Guid.Empty).SourceService.RemoveAsync(source.Id, source.ConcurrencyToken);

        var player = (await _host.Request(_userId).PlayerService.GetForUserAsync(_userId)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(removed.Successful, Is.True);
            Assert.That(player.CurrentSourceId, Is.Null);
            Assert.That(player.IsPlaying, Is.False);
        });
    }

    [Test]
    public async Task RemoveSource_StaleToken_KeepsSourceAndPlayers()
    {
        var source = await CreateSourceAsync("Lofi", isActive: true);
        await PlayAsync(_userId, source.Id);

        var removed = await _host.Request(Guid.Empty).SourceService.RemoveAsync(source.Id, "stale");

        var player = (await _host.Request(_userId).PlayerService.GetForUserAsync(_userId)).Value!;
        Assert.Multiple(() =>
        {
            Assert.That(removed.Successful, Is.False);
            Assert.That(player.IsPlaying, Is.True);
        });
    }

    [Test]
    public async Task CreateSource_HttpUrl_FailsValidation()
    {
        var result = await _host.Request(Guid.Empty).SourceService.CreateAsync(new MusicSource { Title = "Lofi", StreamUrl = "http://example.com" });

        Assert.That(result.Error?.Code, Is.EqualTo(DomainValidation.ValidationFailedCode));
    }

    [Test]
    public async Task GetMusicSources_ReturnsActiveOnlyBySortOrder()
    {
        var second = await CreateSourceAsync("Second", isActive: true, sortOrder: 2);
        await CreateSourceAsync("Hidden", isActive: false, sortOrder: 0);
        var first = await CreateSourceAsync("First", isActive: true, sortOrder: 1);

        var sources = ValueOf(await _host.Request(_userId).MusicSourcesController.GetActive());

        Assert.That(sources.Select(source => source.Id), Is.EqualTo(new[] { first.Id, second.Id }));
    }

    private async Task<MusicSource> CreateSourceAsync(string title, bool isActive, int sortOrder = 0)
    {
        var result = await _host.Request(Guid.Empty).SourceService.CreateAsync(new MusicSource
        {
            Title = title,
            StreamUrl = $"https://stream.example.com/{title.ToLowerInvariant()}",
            IsActive = isActive,
            SortOrder = sortOrder
        });
        return result.Value!;
    }

    private async Task<string> PlayerTokenAsync(Guid userId)
    {
        return ValueOf(await _host.Request(userId).StateController.Get()).Player.ConcurrencyToken;
    }

    private async Task PlayAsync(Guid userId, Guid sourceId)
    {
        var player = ValueOf(await _host.Request(userId, await PlayerTokenAsync(userId)).PlayerController.SelectSource(new PlayerSourceDto { SourceId = sourceId }));
        await _host.Request(userId, player.ConcurrencyToken).PlayerController.Play();
    }

    private static MusicSource Copy(MusicSource source, bool isActive) => new()
    {
        Id = source.Id,
        ConcurrencyToken = source.ConcurrencyToken,
        Title = source.Title,
        StreamUrl = source.StreamUrl,
        IsActive = isActive,
        SortOrder = source.SortOrder
    };
}
