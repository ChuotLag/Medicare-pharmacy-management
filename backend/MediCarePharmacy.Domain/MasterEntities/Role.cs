using MediCarePharmacy.Domain.Enums;

namespace MediCarePharmacy.Domain.MasterEntities;

public class Role
{
    public Guid Id { get; set; }
    public SystemRoleName Name { get; set; }
    public string DisplayName { get; set; } = string.Empty;

    public ICollection<User> Users { get; set; } = new List<User>();
}
