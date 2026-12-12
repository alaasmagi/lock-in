using System.Threading.RateLimiting;
using Application;
using Asp.Versioning;
using Base.Cache;
using Base.Contracts.DataAccess;
using Base.Contracts.DTO;
using Base.Contracts.Cache;
using Base.Authorization;
using Base.Keycloak.Authentication;
using Base.Message.RabbitMQ;
using Contracts.Application;
using Contracts.DataAccess;
using Contracts.External;
using DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;
using DTO.DataAccess.Mappers;
using DTO.Web;
using DTO.Web.Mappers;
using External.Cache;
using External.RabbitMQ;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;
using Web.API.Hubs;

namespace Web.Configuration;

public static class ServiceConfiguration
{
    public static void ConfigureApplicationServices(this WebApplicationBuilder builder)
    {
        var appPort = RequiredConfiguration.AppPort();
        var keycloakOptions = RequiredConfiguration.KeycloakOptions();
        var rabbitMqOptions = RequiredConfiguration.RabbitMqOptions();
        var appMessagingOptions = RequiredConfiguration.AppMessagingOptions();
        var redisConnectionString = RequiredConfiguration.RedisConnectionString();
        var baseCacheOptions = RequiredConfiguration.BaseCacheOptions();
        var apiRateLimitOptions = RequiredConfiguration.ApiRateLimitOptions();
        var corsAllowedOrigins = RequiredConfiguration.CorsAllowedOrigins();
        var webClientOptions = RequiredConfiguration.WebClientOptions();

        builder.WebHost.UseUrls($"http://+:{appPort}");
        builder.ConfigureApplicationLogging();
        builder.ConfigureGlitchtip();

        builder.Services
            .AddDataAccess()
            .AddApplicationServices()
            .AddApplicationAuthentication(keycloakOptions)
            .AddApplicationCache(redisConnectionString, baseCacheOptions)
            .AddApplicationMessaging(rabbitMqOptions, appMessagingOptions)
            .AddApplicationMvc(webClientOptions)
            .AddApplicationApi(apiRateLimitOptions)
            .AddWebClientCors(corsAllowedOrigins);

        builder.Services.ConfigureForwardedHeaders();
    }

    private static IServiceCollection AddApplicationCache(
        this IServiceCollection services,
        string redisConnectionString,
        BaseCacheOptions baseCacheOptions)
    {
        services.AddSingleton(baseCacheOptions);
        services.AddSingleton<IBaseCacheSerializer, BaseJsonCacheSerializer>();
        services.AddSingleton<IBaseCacheKeyBuilder, BaseCacheKeyBuilder>();
        services.AddSingleton<IConnectionMultiplexer>(_ =>
            ConnectionMultiplexer.Connect(redisConnectionString));
        services.AddSingleton<IAppCache, RedisCache>();
        services.AddSingleton<IBaseCache>(provider => provider.GetRequiredService<IAppCache>());

        return services;
    }

    private static IServiceCollection AddDataAccess(this IServiceCollection services)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(RequiredConfiguration.AppConnectionString()));
        services.AddScoped<DbContext>(provider => provider.GetRequiredService<AppDbContext>());
        services.AddDatabaseDeveloperPageExceptionFilter();

        services.AddScoped<IMapper<AppUser, AppUserEntity>, AppUserEntityMapper>();
        services.AddScoped<IMapper<AppUserDto, AppUser>, AppUserDtoMapper>();
        services.AddScoped<IMapper<TodoItem, TodoItemEntity>, TodoItemEntityMapper>();
        services.AddScoped<IMapper<PomodoroSettings, PomodoroSettingsEntity>, PomodoroSettingsEntityMapper>();
        services.AddScoped<IMapper<TimerState, TimerStateEntity>, TimerStateEntityMapper>();
        services.AddScoped<IMapper<PlayerState, PlayerStateEntity>, PlayerStateEntityMapper>();
        services.AddScoped<IMapper<MusicSource, MusicSourceEntity>, MusicSourceEntityMapper>();
        services.AddScoped<IMapper<FocusSession, FocusSessionEntity>, FocusSessionEntityMapper>();
        services.AddScoped<IMapper<TodoDto, TodoItem>, TodoDtoMapper>();
        services.AddScoped<IMapper<SettingsDto, PomodoroSettings>, SettingsDtoMapper>();
        services.AddScoped<IMapper<TimerDto, TimerSnapshot>, TimerDtoMapper>();
        services.AddScoped<IMapper<PlayerDto, PlayerState>, PlayerDtoMapper>();
        services.AddScoped<IMapper<MusicSourceDto, MusicSource>, MusicSourceDtoMapper>();
        services.AddScoped<IMapper<StateDto, BoardState>, StateDtoMapper>();

        services.AddScoped<IAppUserRepository, AppUserRepository>();
        services.AddScoped<IProcessedMessageRepository, ProcessedMessageRepository>();
        services.AddScoped<ITodoItemRepository, TodoItemRepository>();
        services.AddScoped<IPomodoroSettingsRepository, PomodoroSettingsRepository>();
        services.AddScoped<ITimerStateRepository, TimerStateRepository>();
        services.AddScoped<IPlayerStateRepository, PlayerStateRepository>();
        services.AddScoped<IMusicSourceRepository, MusicSourceRepository>();
        services.AddScoped<IFocusSessionRepository, FocusSessionRepository>();
        services.AddScoped<IBaseUow, DataAccessUow>();

        return services;
    }

    private static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IAppUserService, AppUserService>();
        services.AddScoped<ITodoItemService, TodoItemService>();
        services.AddScoped<IPomodoroSettingsService, PomodoroSettingsService>();
        services.AddScoped<ITimerService, TimerService>();
        services.AddScoped<IPlayerStateService, PlayerStateService>();
        services.AddScoped<IMusicSourceService, MusicSourceService>();
        services.AddScoped<IBoardStateService, BoardStateService>();
        services.AddScoped<IBoardNotifier, BoardHubNotifier>();
        services.AddSignalR();
        services.AddHostedService<PhaseExpiryService>();
        services.AddScoped<IProcessedMessageService, ProcessedMessageService>();
        services.AddScoped<IIdentityEventHandler, IdentityEventHandler>();
        services.AddHostedService<ProcessedMessageCleanupService>();

        return services;
    }

    private static IServiceCollection AddApplicationAuthentication(
        this IServiceCollection services,
        KeycloakOptions keycloakOptions)
    {
        services.AddHttpContextAccessor();
        services.AddKeycloakOidc(keycloakOptions)
            .AddKeycloakJwtBearer(keycloakOptions);
        services.AddHubQueryToken();
        services.AddPermissionAuthorization();
        // Overrides the deny-by-default fallback of AddPermissionAuthorization so MVC pages keep requiring only a login.
        services.AddAuthorization(options =>
        {
            options.FallbackPolicy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build();
        });

        return services;
    }

    private static IServiceCollection AddApplicationMessaging(
        this IServiceCollection services,
        RabbitMqOptions rabbitMqOptions,
        AppMessagingOptions appMessagingOptions)
    {
        services.AddSingleton(appMessagingOptions);
        services.AddRabbitMqPublisher(rabbitMqOptions);
        services.AddSingleton<IAppEventPublisher, External.RabbitMQ.RabbitMqEventPublisher>();
        services.AddSingleton<RabbitMqEventHandler>();
        services.AddRabbitMqConsumer<RabbitMqEventConsumer>();

        return services;
    }

    private static IServiceCollection AddApplicationMvc(this IServiceCollection services, WebClientOptions webClientOptions)
    {
        services.AddSingleton(webClientOptions);
        services.AddControllersWithViews()
            .AddRazorOptions(options =>
            {
                options.ViewLocationFormats.Clear();
                options.ViewLocationFormats.Add("/MVC/Views/{1}/{0}.cshtml");
                options.ViewLocationFormats.Add("/MVC/Views/Shared/{0}.cshtml");
            });

        // Unhandled exceptions outside Development return a ProblemDetails response; there is no error page design.
        services.AddProblemDetails();

        return services;
    }

    private static IServiceCollection AddApplicationApi(
        this IServiceCollection services,
        ApiRateLimitOptions apiRateLimitOptions)
    {
        services.AddHealthChecks()
            .AddCheck<DatabaseHealthCheck>("database")
            .AddCheck<RabbitMqHealthCheck>("rabbitmq");
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen();
        services
            .AddApiVersioning(options =>
            {
                options.DefaultApiVersion = new ApiVersion(1, 0);
                options.AssumeDefaultVersionWhenUnspecified = true;
                options.ReportApiVersions = true;
            })
            .AddMvc()
            .AddApiExplorer(options =>
            {
                options.GroupNameFormat = "'v'VVV";
                options.SubstituteApiVersionInUrl = true;
            });
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(RateLimitPolicies.Api, context =>
                RateLimitPartition.GetFixedWindowLimiter(ApiRateLimitPartition.KeyFor(context), _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = apiRateLimitOptions.PermitLimit,
                    Window = TimeSpan.FromSeconds(apiRateLimitOptions.WindowSeconds),
                    QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                    QueueLimit = apiRateLimitOptions.QueueLimit
                }));
        });

        return services;
    }

    private static void ConfigureForwardedHeaders(this IServiceCollection services)
    {
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders =
                ForwardedHeaders.XForwardedFor |
                ForwardedHeaders.XForwardedProto |
                ForwardedHeaders.XForwardedHost;

            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });
    }
}
