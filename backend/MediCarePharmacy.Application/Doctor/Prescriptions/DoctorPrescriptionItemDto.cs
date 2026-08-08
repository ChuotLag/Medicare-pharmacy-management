namespace MediCarePharmacy.Application.Doctor.Prescriptions;

public sealed record DoctorPrescriptionItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    int Quantity,
    string? Note);
