using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.ElectronicInvoices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store")]
public class StoreElectronicInvoicesController(IElectronicInvoiceService electronicInvoiceService) : ControllerBase
{
    [HttpGet("electronic-invoices")]
    public async Task<ActionResult> GetInvoices([FromQuery] ElectronicInvoiceQueryRequest request, CancellationToken cancellationToken)
    {
        var response = await electronicInvoiceService.GetInvoicesAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("electronic-invoices/{id:guid}")]
    public async Task<ActionResult<ElectronicInvoiceDetailDto>> GetInvoice(Guid id, CancellationToken cancellationToken)
    {
        try
        {
            var response = await electronicInvoiceService.GetInvoiceAsync(id, cancellationToken);
            return response is null ? NotFound(new { message = "Electronic invoice was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("electronic-invoices")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<ElectronicInvoiceDetailDto>> CreateInvoice(
        ElectronicInvoiceCreateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await electronicInvoiceService.CreateInvoiceAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetInvoice), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("electronic-invoices/{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<ElectronicInvoiceDetailDto>> UpdateInvoice(
        Guid id,
        ElectronicInvoiceUpdateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await electronicInvoiceService.UpdateInvoiceAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Electronic invoice was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("electronic-invoices/{id:guid}/cancel")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<ElectronicInvoiceDetailDto>> CancelInvoice(
        Guid id,
        ElectronicInvoiceCancelRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await electronicInvoiceService.CancelInvoiceAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Electronic invoice was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("orders/{orderId:guid}/electronic-invoice")]
    public async Task<ActionResult<ElectronicInvoiceDetailDto>> GetInvoiceByOrder(Guid orderId, CancellationToken cancellationToken)
    {
        try
        {
            var response = await electronicInvoiceService.GetInvoiceByOrderAsync(orderId, cancellationToken);
            return response is null ? NotFound(new { message = "Electronic invoice was not found for this order." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
