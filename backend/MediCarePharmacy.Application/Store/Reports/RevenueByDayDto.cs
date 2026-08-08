namespace MediCarePharmacy.Application.Store.Reports;

public sealed record RevenueByDayDto(
    DateTime Date,
    decimal TotalRevenue,
    int CompletedOrderCount);
