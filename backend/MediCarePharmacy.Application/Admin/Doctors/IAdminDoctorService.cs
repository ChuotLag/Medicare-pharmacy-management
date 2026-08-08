using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Admin.Doctors;

public interface IAdminDoctorService
{
    Task<AdminDoctorDto> CreateDoctorAsync(AdminDoctorCreateRequest request, CancellationToken cancellationToken = default);
    Task<PagedResultDto<AdminDoctorDto>> GetDoctorsAsync(AdminDoctorQueryRequest request, CancellationToken cancellationToken = default);
    Task<AdminDoctorDto?> GetDoctorAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<AdminDoctorDto?> UpdateDoctorAsync(Guid userId, AdminDoctorUpdateRequest request, CancellationToken cancellationToken = default);
}
