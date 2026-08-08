namespace MediCarePharmacy.Domain.MasterEntities;

public class Store
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public TenantConnectionString? TenantConnectionString { get; set; }
    public ICollection<UserStore> UserStores { get; set; } = new List<UserStore>();
}
