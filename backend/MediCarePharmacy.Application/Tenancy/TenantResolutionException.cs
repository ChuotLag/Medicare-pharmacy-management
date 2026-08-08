namespace MediCarePharmacy.Application.Tenancy;

public sealed class TenantResolutionException : InvalidOperationException
{
    public TenantResolutionException(string message) : base(message)
    {
    }
}
