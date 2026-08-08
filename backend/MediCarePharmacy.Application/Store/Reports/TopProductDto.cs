namespace MediCarePharmacy.Application.Store.Reports;

public sealed record TopProductDto(
    Guid ProductId,
    string ProductName,
    int TotalQuantitySold,
    decimal TotalRevenue);
