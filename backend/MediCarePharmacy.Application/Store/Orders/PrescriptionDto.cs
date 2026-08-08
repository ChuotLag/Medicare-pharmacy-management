namespace MediCarePharmacy.Application.Store.Orders;

public sealed record PrescriptionDto(
    Guid Id,
    Guid OrderId,
    Guid? CustomerId,
    Guid? DoctorId,
    string? PrescriptionImageUrl,
    string ReviewStatus,
    string? DoctorNote,
    DateTime? ReviewedAt,
    DateTime CreatedAt,
    IReadOnlyCollection<PrescriptionItemDto> Items);
