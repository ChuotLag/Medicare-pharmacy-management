using MediCarePharmacy.Application.Tenancy;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Tenancy;

public sealed class StoreDbContextFactory(ITenantService tenantService) : IStoreDbContextFactory
{
    public async Task<StoreDbContext> CreateCurrentStoreDbContextAsync(CancellationToken cancellationToken = default)
    {
        var connectionString = await tenantService.GetCurrentStoreConnectionStringAsync(cancellationToken);
        await StoreDatabaseMigrator.MigrateOrRepairAsync(connectionString, cancellationToken);
        return CreateDbContext(connectionString);
    }

    public async Task<StoreDbContext> CreateStoreDbContextAsync(Guid storeId, CancellationToken cancellationToken = default)
    {
        var connectionString = await tenantService.GetStoreConnectionStringAsync(storeId, cancellationToken);
        await StoreDatabaseMigrator.MigrateOrRepairAsync(connectionString, cancellationToken);
        return CreateDbContext(connectionString);
    }

    private static StoreDbContext CreateDbContext(string connectionString)
    {
        var options = new DbContextOptionsBuilder<StoreDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        return new StoreDbContext(options);
    }
}
