using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Web.Configuration;

namespace Tests;

public class CorsConfigurationTests
{
    private const string AllowedOrigin = "https://lockin.example.com";

    [TestCase(AllowedOrigin, true)]
    [TestCase("https://evil.example.com", false)]
    public async Task WebClientPolicy_Preflight_AllowsOnlyConfiguredOrigins(string origin, bool allowed)
    {
        var result = await EvaluatePreflight(origin);

        Assert.That(result.IsOriginAllowed, Is.EqualTo(allowed));
    }

    [Test]
    public async Task WebClientPolicy_Preflight_AllowsBearerAndIfMatchWithoutCredentials()
    {
        var result = await EvaluatePreflight(AllowedOrigin);

        Assert.Multiple(() =>
        {
            Assert.That(result.AllowedHeaders, Does.Contain("Authorization").And.Contain("If-Match"));
            Assert.That(result.AllowedMethods, Does.Contain("PUT"));
            Assert.That(result.SupportsCredentials, Is.False);
        });
    }

    private static async Task<CorsResult> EvaluatePreflight(string origin)
    {
        var provider = new ServiceCollection()
            .AddLogging()
            .AddWebClientCors([AllowedOrigin])
            .BuildServiceProvider();

        var context = new DefaultHttpContext { RequestServices = provider };
        context.Request.Method = HttpMethods.Options;
        context.Request.Headers.Origin = origin;
        context.Request.Headers.AccessControlRequestMethod = HttpMethods.Put;
        context.Request.Headers.AccessControlRequestHeaders = "Authorization, If-Match";

        var policy = await provider.GetRequiredService<ICorsPolicyProvider>()
            .GetPolicyAsync(context, CorsConfiguration.WebClient);
        return provider.GetRequiredService<ICorsService>().EvaluatePolicy(context, policy!);
    }
}
