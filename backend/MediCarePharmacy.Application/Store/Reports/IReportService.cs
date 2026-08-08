namespace MediCarePharmacy.Application.Store.Reports;

public interface IReportService
{
    Task<RevenueSummaryDto> GetRevenueSummaryAsync(ReportQueryRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<RevenueByDayDto>> GetRevenueByDayAsync(ReportQueryRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<TopProductDto>> GetTopProductsAsync(ReportQueryRequest request, int? top = null, CancellationToken cancellationToken = default);
    Task<OrdersSummaryDto> GetOrdersSummaryAsync(ReportQueryRequest request, CancellationToken cancellationToken = default);
}
