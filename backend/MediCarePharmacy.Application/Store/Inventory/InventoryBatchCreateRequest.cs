namespace MediCarePharmacy.Application.Store.Inventory;

public sealed record InventoryBatchCreateRequest(
    Guid ProductId,
    string BatchNumber,
    int Quantity,
    decimal ImportPrice,
    decimal SellingPrice,
    DateTime ManufactureDate,
    DateTime ExpiryDate,
    int LowStockThreshold);
