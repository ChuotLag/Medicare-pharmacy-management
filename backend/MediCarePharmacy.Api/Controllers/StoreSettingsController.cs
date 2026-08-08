using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/settings")]
public sealed class StoreSettingsController(IStoreSettingService storeSettingService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<StoreSettingDto>> Get(CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await storeSettingService.GetAsync(cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<StoreSettingDto>> Update(
        StoreSettingUpdateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await storeSettingService.UpdateAsync(request, cancellationToken));
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
