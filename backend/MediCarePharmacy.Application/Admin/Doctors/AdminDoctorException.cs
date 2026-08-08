namespace MediCarePharmacy.Application.Admin.Doctors;

public sealed class AdminDoctorException : InvalidOperationException
{
    public AdminDoctorException(string message) : base(message)
    {
    }
}
