using MediCarePharmacy.Infrastructure.Data;

namespace MediCarePharmacy.Infrastructure.Tenancy;

public interface IStoreDbContextFactory
{
    Task<StoreDbContext> CreateCurrentStoreDbContextAsync(CancellationToken cancellationToken = default);
    Task<StoreDbContext> CreateStoreDbContextAsync(Guid storeId, CancellationToken cancellationToken = default);
}
