namespace MediCarePharmacy.Application.Auth;

public sealed record CurrentUserResponse(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    IReadOnlyCollection<UserStoreResponse> Stores);
