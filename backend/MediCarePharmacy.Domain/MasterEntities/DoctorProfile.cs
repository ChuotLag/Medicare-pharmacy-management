namespace MediCarePharmacy.Domain.MasterEntities;

public class DoctorProfile
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string? PhoneNumber { get; set; }
    public string LicenseNumber { get; set; } = string.Empty;
    public string? Specialization { get; set; }
    public bool IsAvailableForReview { get; set; } = true;

    public User? User { get; set; }
}
