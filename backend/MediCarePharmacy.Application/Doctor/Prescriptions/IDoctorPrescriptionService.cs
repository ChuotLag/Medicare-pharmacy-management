using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Doctor.Prescriptions;

public interface IDoctorPrescriptionService
{
    Task<PagedResultDto<DoctorPrescriptionListDto>> GetPendingAsync(
        DoctorPrescriptionQueryRequest request,
        CancellationToken cancellationToken = default);

    Task<DoctorPrescriptionDetailDto?> GetDetailAsync(Guid prescriptionId, CancellationToken cancellationToken = default);

    Task<DoctorPrescriptionDetailDto?> ApproveAsync(
        Guid prescriptionId,
        DoctorPrescriptionApproveRequest request,
        CancellationToken cancellationToken = default);

    Task<DoctorPrescriptionDetailDto?> RejectAsync(
        Guid prescriptionId,
        DoctorPrescriptionRejectRequest request,
        CancellationToken cancellationToken = default);
}
