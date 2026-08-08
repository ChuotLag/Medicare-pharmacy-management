using System.Security.Claims;
using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Api.Services;

public sealed class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    private ClaimsPrincipal? User => httpContextAccessor.HttpContext?.User;

    public Guid? UserId
    {
        get
        {
            var value = User?.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(value, out var userId) ? userId : null;
        }
    }

    public string? Role => User?.FindFirstValue(ClaimTypes.Role);

    public Guid? StoreId
    {
        get
        {
            var defaultStoreId = User?.FindFirstValue("default_store_id");
            if (Guid.TryParse(defaultStoreId, out var storeId))
            {
                return storeId;
            }

            var storeIds = User?.FindAll("store_id").Select(claim => claim.Value).ToArray() ?? [];
            return storeIds.Length == 1 && Guid.TryParse(storeIds[0], out storeId) ? storeId : null;
        }
    }

    public bool IsAuthenticated => User?.Identity?.IsAuthenticated == true;
}
