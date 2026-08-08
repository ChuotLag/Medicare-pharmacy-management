using MediCarePharmacy.Application.Doctor.Prescriptions;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Tenancy;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "Doctor")]
[Route("api/doctor/prescriptions")]
public class DoctorPrescriptionsController(IDoctorPrescriptionService doctorPrescriptionService) : ControllerBase
{
    [HttpGet("pending")]
    public async Task<ActionResult> GetPending([FromQuery] DoctorPrescriptionQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await doctorPrescriptionService.GetPendingAsync(request, cancellationToken);
            return Ok(response);
        }
        catch (TenantResolutionException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DoctorPrescriptionDetailDto>> GetDetail(Guid id, CancellationToken cancellationToken)
    {
        try
        {
            var response = await doctorPrescriptionService.GetDetailAsync(id, cancellationToken);
            return response is null ? NotFound(new { message = "Prescription was not found in the review queue." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (TenantResolutionException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("{id:guid}/approve")]
    public async Task<ActionResult<DoctorPrescriptionDetailDto>> Approve(
        Guid id,
        DoctorPrescriptionApproveRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await doctorPrescriptionService.ApproveAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Prescription was not found in the review queue." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (TenantResolutionException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("{id:guid}/reject")]
    public async Task<ActionResult<DoctorPrescriptionDetailDto>> Reject(
        Guid id,
        DoctorPrescriptionRejectRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await doctorPrescriptionService.RejectAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Prescription was not found in the review queue." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (TenantResolutionException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
