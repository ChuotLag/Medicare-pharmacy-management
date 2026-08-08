namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderUpdateRequest(
    Guid? CustomerId,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerAddress,
    string? CustomerNote,
    string? Note,
    string? PatientClinicalNote,
    IReadOnlyCollection<OrderLineRequest> Items);
