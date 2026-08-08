namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderDetailDto(
    Guid Id,
    Guid? CustomerId,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerAddress,
    OrderCustomerDto? Customer,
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
    DateTime? CancelledAt,
    IReadOnlyCollection<OrderItemDto> Items,
    PrescriptionDto? Prescription);
