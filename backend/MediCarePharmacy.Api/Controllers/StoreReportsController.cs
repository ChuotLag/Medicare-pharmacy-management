using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Reports;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/reports")]
public class StoreReportsController(IReportService reportService) : ControllerBase
{
    [HttpGet("revenue-summary")]
    public async Task<ActionResult<RevenueSummaryDto>> GetRevenueSummary(
        [FromQuery] ReportQueryRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await reportService.GetRevenueSummaryAsync(request, cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("revenue-by-day")]
    public async Task<ActionResult<IReadOnlyCollection<RevenueByDayDto>>> GetRevenueByDay(
        [FromQuery] ReportQueryRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await reportService.GetRevenueByDayAsync(request, cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("top-products")]
    public async Task<ActionResult<IReadOnlyCollection<TopProductDto>>> GetTopProducts(
        [FromQuery] ReportQueryRequest request,
        [FromQuery] int? top,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await reportService.GetTopProductsAsync(request, top, cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("orders-summary")]
    public async Task<ActionResult<OrdersSummaryDto>> GetOrdersSummary(
        [FromQuery] ReportQueryRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await reportService.GetOrdersSummaryAsync(request, cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
