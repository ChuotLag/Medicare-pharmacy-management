namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderDto(
    Guid Id,
    Guid? CustomerId,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerAddress,
    string OrderCode,
    string Status,
    string PrescriptionReviewStatus,
    decimal TotalAmount,
    decimal PaidAmount,
    string? Note,
    string? PatientClinicalNote,
    Guid CreatedByUserId,
    DateTime CreatedAt,
    DateTime? CompletedAt,
    DateTime? CancelledAt);
