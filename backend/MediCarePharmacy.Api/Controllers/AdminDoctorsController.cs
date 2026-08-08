using MediCarePharmacy.Application.Admin.Doctors;
using MediCarePharmacy.Application.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "SystemAdmin")]
[Route("api/admin/doctors")]
public class AdminDoctorsController(IAdminDoctorService adminDoctorService) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<AdminDoctorDto>> CreateDoctor(
        AdminDoctorCreateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await adminDoctorService.CreateDoctorAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetDoctor), new { id = response.UserId }, response);
        }
        catch (AdminDoctorException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<PagedResultDto<AdminDoctorDto>>> GetDoctors(
        [FromQuery] AdminDoctorQueryRequest request,
        CancellationToken cancellationToken)
    {
        var response = await adminDoctorService.GetDoctorsAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminDoctorDto>> GetDoctor(Guid id, CancellationToken cancellationToken)
    {
        var response = await adminDoctorService.GetDoctorAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Doctor was not found." }) : Ok(response);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AdminDoctorDto>> UpdateDoctor(
        Guid id,
        AdminDoctorUpdateRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var response = await adminDoctorService.UpdateDoctorAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Doctor was not found." }) : Ok(response);
        }
        catch (AdminDoctorException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
