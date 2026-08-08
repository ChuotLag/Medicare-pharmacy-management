namespace MediCarePharmacy.Application.Store.Products;

public sealed record ProductUpdateRequest(
    string Name,
    string? Description,
    decimal Price,
    string? ImageUrl,
    string? Barcode,
    Guid CategoryId,
    bool IsActive,
    bool IsPrescriptionRequired);
