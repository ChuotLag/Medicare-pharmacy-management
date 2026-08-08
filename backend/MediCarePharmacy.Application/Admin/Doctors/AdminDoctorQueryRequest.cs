namespace MediCarePharmacy.Application.Admin.Doctors;

public sealed class AdminDoctorQueryRequest
{
    public string? Keyword { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
