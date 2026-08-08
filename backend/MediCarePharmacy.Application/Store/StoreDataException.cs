namespace MediCarePharmacy.Application.Store;

public sealed class StoreDataException : InvalidOperationException
{
    public StoreDataException(string message) : base(message)
    {
    }
}
