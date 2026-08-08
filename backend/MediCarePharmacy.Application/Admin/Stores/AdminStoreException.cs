namespace MediCarePharmacy.Application.Admin.Stores;

public sealed class AdminStoreException : InvalidOperationException
{
    public AdminStoreException(string message) : base(message)
    {
    }
}
