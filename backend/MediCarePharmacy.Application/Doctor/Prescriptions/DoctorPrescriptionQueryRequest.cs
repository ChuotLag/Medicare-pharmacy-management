namespace MediCarePharmacy.Application.Doctor.Prescriptions;

public sealed class DoctorPrescriptionQueryRequest
{
    public string? Keyword { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
