namespace MediCarePharmacy.Application.Store.Products;

public sealed record ProductDto(
    Guid Id,
    string Name,
    string? Description,
    decimal Price,
    string? ImageUrl,
    string? Barcode,
    Guid CategoryId,
    string CategoryName,
    bool IsActive,
    bool IsPrescriptionRequired,
    DateTime CreatedAt,
    DateTime UpdatedAt);
