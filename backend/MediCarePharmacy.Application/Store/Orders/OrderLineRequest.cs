namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderLineRequest(Guid ProductId, int Quantity);
