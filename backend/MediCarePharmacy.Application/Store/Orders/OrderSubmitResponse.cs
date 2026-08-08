namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderSubmitResponse(
    Guid OrderId,
    string Status,
    string PrescriptionReviewStatus,
    Guid? PrescriptionId,
    bool RequiresDoctorApproval);
