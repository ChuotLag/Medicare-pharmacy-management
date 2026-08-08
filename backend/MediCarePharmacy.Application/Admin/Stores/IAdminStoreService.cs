namespace MediCarePharmacy.Application.Admin.Stores;

public interface IAdminStoreService
{
    Task<CreateAdminStoreResponse> CreateStoreAsync(CreateAdminStoreRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<AdminStoreDetailResponse>> GetStoresAsync(CancellationToken cancellationToken = default);
    Task<AdminStoreDetailResponse?> GetStoreAsync(Guid storeId, CancellationToken cancellationToken = default);
}
