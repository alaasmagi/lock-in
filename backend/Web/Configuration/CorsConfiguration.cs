namespace Web.Configuration;

public static class CorsConfiguration
{
    public const string WebClient = "web-client";

    // No AllowCredentials: the web client authenticates with bearer tokens only, never cookies.
    public static IServiceCollection AddWebClientCors(this IServiceCollection services, IReadOnlyList<string> allowedOrigins)
    {
        services.AddCors(options => options.AddPolicy(WebClient, policy => policy
            .WithOrigins(allowedOrigins.ToArray())
            .AllowAnyHeader()
            .AllowAnyMethod()));

        return services;
    }
}
