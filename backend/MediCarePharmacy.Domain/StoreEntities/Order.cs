using MediCarePharmacy.Domain.Enums;

namespace MediCarePharmacy.Domain.StoreEntities;

public class Order
{
    public Guid Id { get; set; }
    public Guid? CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerPhone { get; set; }
    public string? CustomerAddress { get; set; }
    public string OrderCode { get; set; } = string.Empty;
    public OrderStatus Status { get; set; } = OrderStatus.Draft;
    public PrescriptionReviewStatus PrescriptionReviewStatus { get; set; } = PrescriptionReviewStatus.NotRequired;
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public string? Note { get; set; }
    public string? PatientClinicalNote { get; set; }
    public Guid CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    public Customer? Customer { get; set; }
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public Prescription? Prescription { get; set; }
    public ElectronicInvoice? ElectronicInvoice { get; set; }
}
