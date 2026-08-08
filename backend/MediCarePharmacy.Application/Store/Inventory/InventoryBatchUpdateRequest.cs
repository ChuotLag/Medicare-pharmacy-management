namespace MediCarePharmacy.Application.Store.Inventory;

public sealed record InventoryBatchUpdateRequest(
    string BatchNumber,
    int Quantity,
    decimal ImportPrice,
    decimal SellingPrice,
    DateTime ManufactureDate,
    DateTime ExpiryDate,
    int LowStockThreshold,
    bool IsActive = true);
