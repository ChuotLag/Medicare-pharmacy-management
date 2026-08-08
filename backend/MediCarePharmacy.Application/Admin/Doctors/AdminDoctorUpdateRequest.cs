namespace MediCarePharmacy.Application.Admin.Doctors;

public sealed record AdminDoctorUpdateRequest(
    string FullName,
    string? PhoneNumber,
    string? LicenseNumber,
    string? Specialization,
    bool IsActive);
