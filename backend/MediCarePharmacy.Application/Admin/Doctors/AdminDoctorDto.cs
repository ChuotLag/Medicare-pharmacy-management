namespace MediCarePharmacy.Application.Admin.Doctors;

public sealed record AdminDoctorDto(
    Guid UserId,
    Guid DoctorProfileId,
    string FullName,
    string Email,
    string Role,
    string? PhoneNumber,
    string? LicenseNumber,
    string? Specialization,
    bool IsActive);
