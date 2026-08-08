using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Orders;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/orders")]
public class StoreOrdersController(IOrderService orderService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetOrders([FromQuery] OrderQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.GetOrdersAsync(request, cancellationToken);
            return Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OrderDetailDto>> GetOrder(Guid id, CancellationToken cancellationToken)
    {
        var response = await orderService.GetOrderAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Order was not found." }) : Ok(response);
    }

    [HttpPost]
    public async Task<ActionResult<OrderDetailDto>> CreateOrder(OrderCreateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.CreateOrderAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetOrder), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (DbUpdateConcurrencyException)
        {
            return BadRequest(new { message = "Order could not be submitted because it was modified or deleted. Reload the order and try again." });
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<OrderDetailDto>> UpdateOrder(Guid id, OrderUpdateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.UpdateOrderAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Order was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<ActionResult<OrderSubmitResponse>> SubmitOrder(Guid id, CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.SubmitOrderAsync(id, cancellationToken);
            return response is null ? NotFound(new { message = "Order was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("{id:guid}/complete")]
    public async Task<ActionResult<OrderDetailDto>> CompleteOrder(
        Guid id,
        OrderCompleteRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.CompleteOrderAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Order was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<OrderDetailDto>> CancelOrder(
        Guid id,
        OrderCancelRequest? request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await orderService.CancelOrderAsync(id, request ?? new OrderCancelRequest(), cancellationToken);
            return response is null ? NotFound(new { message = "Order was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
