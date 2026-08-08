namespace MediCarePharmacy.Application.Store.Categories;

public sealed record CategoryUpdateRequest(
    string Name,
    string? Description,
    string? ImageUrl,
    bool IsActive);
