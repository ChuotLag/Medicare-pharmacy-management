namespace MediCarePharmacy.Application.Store.Categories;

public sealed record CategoryCreateRequest(
    string Name,
    string? Description,
    string? ImageUrl,
    bool IsActive = true);
