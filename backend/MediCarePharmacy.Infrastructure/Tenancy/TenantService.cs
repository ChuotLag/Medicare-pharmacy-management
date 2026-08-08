using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Tenancy;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Tenancy;

public sealed class TenantService(MasterDbContext masterDbContext, ICurrentUserService currentUserService) : ITenantService
{
    public Task<string> GetCurrentStoreConnectionStringAsync(CancellationToken cancellationToken = default)
    {
        if (currentUserService.StoreId is not { } storeId)
        {
            throw new TenantResolutionException("A storeId claim is required to access store data.");
        }

        return GetStoreConnectionStringAsync(storeId, cancellationToken);
    }

    public async Task<string> GetStoreConnectionStringAsync(Guid storeId, CancellationToken cancellationToken = default)
    {
        var connectionString = await masterDbContext.TenantConnectionStrings
            .AsNoTracking()
            .Where(item => item.StoreId == storeId && item.IsActive && item.Store != null && item.Store.IsActive)
            .Select(item => item.ConnectionString)
            .FirstOrDefaultAsync(cancellationToken);

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new TenantResolutionException($"No active StoreDb connection string was found for store '{storeId}'.");
        }

        return connectionString;
    }
}
