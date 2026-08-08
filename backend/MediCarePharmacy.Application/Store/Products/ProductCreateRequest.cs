namespace MediCarePharmacy.Application.Store.Products;

public sealed record ProductCreateRequest(
    string Name,
    string? Description,
    decimal Price,
    string? ImageUrl,
    string? Barcode,
    Guid CategoryId,
    bool IsActive,
    bool IsPrescriptionRequired);
