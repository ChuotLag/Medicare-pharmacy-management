namespace MediCarePharmacy.Domain.MasterEntities;

public class UserStore
{
    public Guid UserId { get; set; }
    public Guid StoreId { get; set; }
    public bool IsDefault { get; set; }
    public DateTimeOffset AssignedAt { get; set; } = DateTimeOffset.UtcNow;

    public User? User { get; set; }
    public Store? Store { get; set; }
}
