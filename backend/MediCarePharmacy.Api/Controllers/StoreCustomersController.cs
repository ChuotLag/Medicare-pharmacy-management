using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Customers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/customers")]
public class StoreCustomersController(ICustomerService customerService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetCustomers([FromQuery] CustomerQueryRequest request, CancellationToken cancellationToken)
    {
        var response = await customerService.GetCustomersAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CustomerDetailDto>> GetCustomer(Guid id, CancellationToken cancellationToken)
    {
        var response = await customerService.GetCustomerAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Customer was not found." }) : Ok(response);
    }

    [HttpPost]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<CustomerDto>> CreateCustomer(CustomerCreateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await customerService.CreateCustomerAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetCustomer), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<CustomerDto>> UpdateCustomer(
        Guid id,
        CustomerUpdateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await customerService.UpdateCustomerAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Customer was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult> DeleteCustomer(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await customerService.DeleteCustomerAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound(new { message = "Customer was not found." });
    }

    [HttpGet("{id:guid}/orders")]
    public async Task<ActionResult> GetCustomerOrders(
        Guid id,
        [FromQuery] CustomerOrderHistoryQueryRequest request,
        CancellationToken cancellationToken)
    {
        var response = await customerService.GetCustomerOrdersAsync(id, request, cancellationToken);
        return response is null ? NotFound(new { message = "Customer was not found." }) : Ok(response);
    }
}
