namespace MediCarePharmacy.Application.Store.Customers;

public sealed record CustomerOrderHistoryDto(
    Guid OrderId,
    string OrderCode,
    string Status,
    string PrescriptionReviewStatus,
    decimal TotalAmount,
    decimal PaidAmount,
    DateTime CreatedAt,
    DateTime? CompletedAt);
