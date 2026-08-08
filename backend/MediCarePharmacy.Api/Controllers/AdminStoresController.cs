using MediCarePharmacy.Application.Admin.Stores;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "SystemAdmin")]
[Route("api/admin/stores")]
public class AdminStoresController(IAdminStoreService adminStoreService) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<CreateAdminStoreResponse>> CreateStore(
        CreateAdminStoreRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await adminStoreService.CreateStoreAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetStore), new { id = response.StoreId }, response);
        }
        catch (AdminStoreException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyCollection<AdminStoreDetailResponse>>> GetStores(CancellationToken cancellationToken)
    {
        var stores = await adminStoreService.GetStoresAsync(cancellationToken);
        return Ok(stores);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminStoreDetailResponse>> GetStore(Guid id, CancellationToken cancellationToken)
    {
        var store = await adminStoreService.GetStoreAsync(id, cancellationToken);
        return store is null ? NotFound(new { message = "Store was not found." }) : Ok(store);
    }
}
