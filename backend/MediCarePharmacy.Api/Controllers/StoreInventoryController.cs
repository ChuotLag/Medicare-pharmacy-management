using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Inventory;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/inventory")]
public class StoreInventoryController(IInventoryService inventoryService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetInventory([FromQuery] InventoryBatchQueryRequest request, CancellationToken cancellationToken)
    {
        var response = await inventoryService.GetInventoryAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InventoryBatchDto>> GetInventoryBatch(Guid id, CancellationToken cancellationToken)
    {
        var response = await inventoryService.GetInventoryBatchAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Inventory batch was not found." }) : Ok(response);
    }

    [HttpPost]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<InventoryBatchDto>> CreateInventoryBatch(
        InventoryBatchCreateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await inventoryService.CreateInventoryBatchAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetInventoryBatch), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<InventoryBatchDto>> UpdateInventoryBatch(
        Guid id,
        InventoryBatchUpdateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await inventoryService.UpdateInventoryBatchAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Inventory batch was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult> DeleteInventoryBatch(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await inventoryService.DeleteInventoryBatchAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound(new { message = "Inventory batch was not found." });
    }

    [HttpGet("low-stock")]
    public async Task<ActionResult<IReadOnlyCollection<InventoryAlertDto>>> GetLowStock(CancellationToken cancellationToken)
    {
        var response = await inventoryService.GetLowStockAsync(cancellationToken);
        return Ok(response);
    }

    [HttpGet("near-expiry")]
    public async Task<ActionResult<IReadOnlyCollection<InventoryAlertDto>>> GetNearExpiry(
        [FromQuery] int days = 60,
        CancellationToken cancellationToken = default)
    {
        var response = await inventoryService.GetNearExpiryAsync(days, cancellationToken);
        return Ok(response);
    }
}
