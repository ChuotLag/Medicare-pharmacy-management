using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.Inventory;

public interface IInventoryService
{
    Task<PagedResultDto<InventoryBatchDto>> GetInventoryAsync(InventoryBatchQueryRequest request, CancellationToken cancellationToken = default);
    Task<InventoryBatchDto?> GetInventoryBatchAsync(Guid id, CancellationToken cancellationToken = default);
    Task<InventoryBatchDto> CreateInventoryBatchAsync(InventoryBatchCreateRequest request, CancellationToken cancellationToken = default);
    Task<InventoryBatchDto?> UpdateInventoryBatchAsync(Guid id, InventoryBatchUpdateRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteInventoryBatchAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<InventoryAlertDto>> GetLowStockAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<InventoryAlertDto>> GetNearExpiryAsync(int days = 60, CancellationToken cancellationToken = default);
}
