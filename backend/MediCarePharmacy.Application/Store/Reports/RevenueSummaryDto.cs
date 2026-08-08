namespace MediCarePharmacy.Application.Store.Reports;

public sealed record RevenueSummaryDto(
    DateTime FromDate,
    DateTime ToDate,
    decimal TotalRevenue,
    int CompletedOrderCount,
    int CancelledOrderCount,
    int CustomerWithOrderCount,
    int TotalProductsSold,
    decimal AverageOrderValue);
