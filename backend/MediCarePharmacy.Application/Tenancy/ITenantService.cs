namespace MediCarePharmacy.Application.Tenancy;

public interface ITenantService
{
    Task<string> GetCurrentStoreConnectionStringAsync(CancellationToken cancellationToken = default);
    Task<string> GetStoreConnectionStringAsync(Guid storeId, CancellationToken cancellationToken = default);
}
