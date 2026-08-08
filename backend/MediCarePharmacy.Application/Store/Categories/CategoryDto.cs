namespace MediCarePharmacy.Application.Store.Categories;

public sealed record CategoryDto(
    Guid Id,
    string Name,
    string? Description,
    string? ImageUrl,
    bool IsActive,
    DateTime CreatedAt,
    DateTime UpdatedAt);
