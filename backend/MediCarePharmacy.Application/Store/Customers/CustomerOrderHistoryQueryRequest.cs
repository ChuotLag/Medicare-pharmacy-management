namespace MediCarePharmacy.Application.Store.Customers;

public sealed class CustomerOrderHistoryQueryRequest
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
