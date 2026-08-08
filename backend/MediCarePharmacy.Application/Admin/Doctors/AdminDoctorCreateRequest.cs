namespace MediCarePharmacy.Application.Admin.Doctors;

public sealed record AdminDoctorCreateRequest(
    string FullName,
    string Email,
    string Password,
    string? PhoneNumber,
    string? LicenseNumber,
    string? Specialization);
