namespace MediCarePharmacy.Application.Store.Inventory;

public sealed record InventoryBatchDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string BatchNumber,
    int Quantity,
    decimal ImportPrice,
    decimal SellingPrice,
    DateTime ManufactureDate,
    DateTime ExpiryDate,
    int LowStockThreshold,
    bool IsLowStock,
    bool IsNearExpiry,
    bool IsActive,
    DateTime CreatedAt,
    DateTime UpdatedAt);
