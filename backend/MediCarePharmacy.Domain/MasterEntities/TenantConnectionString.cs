namespace MediCarePharmacy.Domain.MasterEntities;

public class TenantConnectionString
{
    public Guid Id { get; set; }
    public Guid StoreId { get; set; }
    public string ConnectionString { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? UpdatedAt { get; set; }

    public Store? Store { get; set; }
}
