using MediCarePharmacy.Domain.Enums;

namespace MediCarePharmacy.Domain.StoreEntities;

public class Prescription
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public Guid? CustomerId { get; set; }
    public Guid? DoctorId { get; set; }
    public string? PrescriptionImageUrl { get; set; }
    public PrescriptionReviewStatus ReviewStatus { get; set; } = PrescriptionReviewStatus.PendingDoctorApproval;
    public string? DoctorNote { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Order? Order { get; set; }
    public Customer? Customer { get; set; }
    public ICollection<PrescriptionItem> Items { get; set; } = new List<PrescriptionItem>();
}
