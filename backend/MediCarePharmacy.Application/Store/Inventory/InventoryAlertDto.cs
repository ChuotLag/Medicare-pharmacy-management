namespace MediCarePharmacy.Application.Store.Inventory;

public sealed record InventoryAlertDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string BatchNumber,
    int Quantity,
    decimal SellingPrice,
    DateTime ExpiryDate,
    int LowStockThreshold,
    bool IsLowStock,
    bool IsNearExpiry);
