namespace MediCarePharmacy.Application.Doctor.Prescriptions;

public sealed record DoctorPrescriptionDetailDto(
    Guid PrescriptionId,
    Guid OrderId,
    string OrderCode,
    string OrderStatus,
    string PrescriptionReviewStatus,
    Guid StoreId,
    string? StoreName,
    Guid? CustomerId,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerAddress,
    string? PatientClinicalNote,
    decimal TotalAmount,
    string? PrescriptionImageUrl,
    string? DoctorNote,
    string ReviewStatus,
    DateTime CreatedAt,
    DateTime? ReviewedAt,
    IReadOnlyCollection<DoctorPrescriptionItemDto> Items);
