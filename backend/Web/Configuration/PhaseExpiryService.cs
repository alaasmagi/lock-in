using Contracts.Application;

namespace Web.Configuration;

public class PhaseExpiryService(
    IServiceScopeFactory scopeFactory,
    TimeProvider timeProvider,
    ILogger<PhaseExpiryService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval, timeProvider);
        do
        {
            // A failed run is reported and retried on the next tick instead of stopping the service.
            try
            {
                using var scope = scopeFactory.CreateScope();
                await scope.ServiceProvider.GetRequiredService<ITimerService>().ExpireDueAsync();
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogError(exception, "Timer phase expiry failed.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
