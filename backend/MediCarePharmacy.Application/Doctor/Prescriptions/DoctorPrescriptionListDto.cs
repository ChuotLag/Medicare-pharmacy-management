namespace MediCarePharmacy.Application.Doctor.Prescriptions;

public sealed record DoctorPrescriptionListDto(
    Guid PrescriptionId,
    Guid OrderId,
    Guid StoreId,
    string? StoreName,
    string? CustomerName,
    string? CustomerPhone,
    string? PrescriptionImageUrl,
    string ReviewStatus,
    DateTime CreatedAt);
