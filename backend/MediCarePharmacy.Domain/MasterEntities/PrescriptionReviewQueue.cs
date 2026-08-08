using MediCarePharmacy.Domain.Enums;

namespace MediCarePharmacy.Domain.MasterEntities;

public class PrescriptionReviewQueue
{
    public Guid Id { get; set; }
    public Guid StoreId { get; set; }
    public Guid StorePrescriptionId { get; set; }
    public Guid StoreOrderId { get; set; }
    public Guid? DoctorUserId { get; set; }
    public PrescriptionReviewStatus Status { get; set; } = PrescriptionReviewStatus.PendingDoctorApproval;
    public string? ReviewNote { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ReviewedAt { get; set; }

    public Store? Store { get; set; }
    public User? DoctorUser { get; set; }
}
