using Base.Authorization;

namespace Web.Configuration;

/// <summary>
/// LockIn permission actions in addition to the standard ones from <see cref="Actions"/>.
/// </summary>
public class AppActions : Actions
{
    public const string Read = "read";
    public const string Update = "update";
}
