namespace MediCarePharmacy.Domain.MasterEntities;

public class User
{
    public Guid Id { get; set; }
    public Guid RoleId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? LastLoginAt { get; set; }

    public Role? Role { get; set; }
    public DoctorProfile? DoctorProfile { get; set; }
    public ICollection<UserStore> UserStores { get; set; } = new List<UserStore>();
}
