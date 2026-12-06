using Microsoft.AspNetCore.Authentication.JwtBearer;
using Web.API.Hubs;

namespace Web.Configuration;

public static class HubTokenAuthentication
{
    public const string QueryParameter = "access_token";

    public static IServiceCollection AddHubQueryToken(this IServiceCollection services)
    {
        services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
        {
            options.Events ??= new JwtBearerEvents();
            var previous = options.Events.OnMessageReceived;
            options.Events.OnMessageReceived = async context =>
            {
                await previous(context);
                ReadQueryToken(context);
            };
        });

        return services;
    }

    public static void ReadQueryToken(MessageReceivedContext context)
    {
        if (context.Token != null || !context.HttpContext.Request.Path.StartsWithSegments(BoardHub.Path))
        {
            return;
        }

        var token = context.Request.Query[QueryParameter].ToString();
        if (!string.IsNullOrEmpty(token))
        {
            context.Token = token;
        }
    }
}
