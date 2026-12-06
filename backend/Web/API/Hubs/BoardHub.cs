using Base.Contracts.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Web.API.Hubs;

[Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
public class BoardHub(ICurrentUser currentUser, TimeProvider timeProvider) : Hub
{
    public const string Path = "/hubs/board";

    public static string UserGroup(Guid userId) => $"user:{userId}";

    public override async Task OnConnectedAsync()
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(currentUser.Id));
        await base.OnConnectedAsync();
    }

    public DateTimeOffset GetServerTime() => timeProvider.GetUtcNow();
}
