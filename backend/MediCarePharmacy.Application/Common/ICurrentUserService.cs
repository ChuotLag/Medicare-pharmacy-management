namespace MediCarePharmacy.Application.Common;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    string? Role { get; }
    Guid? StoreId { get; }
    bool IsAuthenticated { get; }
}
