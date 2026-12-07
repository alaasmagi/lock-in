namespace Web.Configuration;

public static class ApiRateLimitPartition
{
    public static string KeyFor(HttpContext context)
    {
        var subject = context.User.FindFirst("sub")?.Value;
        if (context.User.Identity?.IsAuthenticated == true && !string.IsNullOrWhiteSpace(subject))
        {
            return $"sub:{subject}";
        }

        return $"ip:{context.Connection.RemoteIpAddress}";
    }
}
