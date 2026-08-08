using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Reports;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Infrastructure.Data;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Reports;

public sealed class ReportService(IStoreDbContextFactory storeDbContextFactory) : IReportService
{
    public async Task<RevenueSummaryDto> GetRevenueSummaryAsync(
        ReportQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        var (fromDate, toDate) = ResolveRange(request);
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        var completedOrders = FilterByDate(dbContext.Orders.AsNoTracking(), fromDate, toDate)
            .Where(item => item.Status == OrderStatus.Completed);

        var completedOrderCount = await completedOrders.CountAsync(cancellationToken);
        var totalRevenue = await completedOrders.SumAsync(item => item.TotalAmount, cancellationToken);
        var customerWithOrderCount = await completedOrders
            .Where(item => item.CustomerId != null)
            .Select(item => item.CustomerId)
            .Distinct()
            .CountAsync(cancellationToken);

        var totalProductsSold = await FilterCompletedOrderItemsByDate(dbContext, fromDate, toDate)
            .SumAsync(item => (int?)item.Quantity, cancellationToken) ?? 0;

        var cancelledOrderCount = await FilterByDate(dbContext.Orders.AsNoTracking(), fromDate, toDate)
            .CountAsync(item => item.Status == OrderStatus.Cancelled, cancellationToken);

        var averageOrderValue = completedOrderCount == 0 ? 0m : totalRevenue / completedOrderCount;

        return new RevenueSummaryDto(
            fromDate,
            toDate,
            totalRevenue,
            completedOrderCount,
            cancelledOrderCount,
            customerWithOrderCount,
            totalProductsSold,
            averageOrderValue);
    }

    public async Task<IReadOnlyCollection<RevenueByDayDto>> GetRevenueByDayAsync(
        ReportQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        var (fromDate, toDate) = ResolveRange(request);
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await FilterByDate(dbContext.Orders.AsNoTracking(), fromDate, toDate)
            .Where(item => item.Status == OrderStatus.Completed)
            .GroupBy(item => item.CompletedAt!.Value.Date)
            .OrderBy(item => item.Key)
            .Select(item => new RevenueByDayDto(
                item.Key,
                item.Sum(order => order.TotalAmount),
                item.Count()))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyCollection<TopProductDto>> GetTopProductsAsync(
        ReportQueryRequest request,
        int? top = null,
        CancellationToken cancellationToken = default)
    {
        var (fromDate, toDate) = ResolveRange(request);
        var take = NormalizeTop(top);
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        var products = await FilterCompletedOrderItemsByDate(dbContext, fromDate, toDate)
            .GroupBy(item => new { item.ProductId, item.ProductName })
            .Select(item => new
            {
                item.Key.ProductId,
                item.Key.ProductName,
                TotalQuantitySold = item.Sum(orderItem => orderItem.Quantity),
                TotalRevenue = item.Sum(orderItem => orderItem.TotalPrice)
            })
            .OrderByDescending(item => item.TotalQuantitySold)
            .ThenByDescending(item => item.TotalRevenue)
            .Take(take)
            .ToArrayAsync(cancellationToken);

        return products
            .Select(item => new TopProductDto(
                item.ProductId,
                item.ProductName,
                item.TotalQuantitySold,
                item.TotalRevenue))
            .ToArray();
    }

    public async Task<OrdersSummaryDto> GetOrdersSummaryAsync(
        ReportQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        var (fromDate, toDate) = ResolveRange(request);
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        var orders = await FilterByDate(dbContext.Orders.AsNoTracking(), fromDate, toDate)
            .Select(item => new
            {
                item.Status,
                item.PrescriptionReviewStatus
            })
            .ToArrayAsync(cancellationToken);

        var ordersByStatus = Enum.GetValues<OrderStatus>()
            .ToDictionary(
                status => status.ToString(),
                status => orders.Count(item => item.Status == status));

        var ordersByReviewStatus = Enum.GetValues<PrescriptionReviewStatus>()
            .ToDictionary(
                status => status.ToString(),
                status => orders.Count(item => item.PrescriptionReviewStatus == status));

        return new OrdersSummaryDto(fromDate, toDate, ordersByStatus, ordersByReviewStatus);
    }

    private static IQueryable<Domain.StoreEntities.Order> FilterByDate(
        IQueryable<Domain.StoreEntities.Order> query,
        DateTime fromDate,
        DateTime toDate)
    {
        return query.Where(item => item.CreatedAt >= fromDate && item.CreatedAt <= toDate);
    }

    private static IQueryable<Domain.StoreEntities.OrderItem> FilterCompletedOrderItemsByDate(
        StoreDbContext dbContext,
        DateTime fromDate,
        DateTime toDate)
    {
        return dbContext.OrderItems
            .AsNoTracking()
            .Where(item => item.Order != null
                && item.Order.Status == OrderStatus.Completed
                && item.Order.CreatedAt >= fromDate
                && item.Order.CreatedAt <= toDate);
    }

    private static (DateTime FromDate, DateTime ToDate) ResolveRange(ReportQueryRequest request)
    {
        var now = DateTime.UtcNow;
        var fromDate = NormalizeDate(request.FromDate) ?? now.AddDays(-30);
        var toDate = NormalizeDate(request.ToDate) ?? now;

        if (fromDate > toDate)
        {
            throw new StoreDataException("fromDate must be less than or equal to toDate.");
        }

        return (fromDate, toDate);
    }

    private static DateTime? NormalizeDate(DateTime? value)
    {
        return value?.Kind switch
        {
            DateTimeKind.Local => value.Value.ToUniversalTime(),
            _ => value
        };
    }

    private static int NormalizeTop(int? top)
    {
        return top switch
        {
            null => 10,
            < 1 => 10,
            > 100 => 100,
            _ => top.Value
        };
    }
}
