namespace MediCarePharmacy.Application.Store.Settings;

public interface IStoreSettingService
{
    Task<StoreSettingDto> GetAsync(CancellationToken cancellationToken = default);
    Task<StoreSettingDto> UpdateAsync(StoreSettingUpdateRequest request, CancellationToken cancellationToken = default);
}
