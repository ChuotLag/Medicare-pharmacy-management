namespace MediCarePharmacy.Application.Store.Reports;

public sealed record OrdersSummaryDto(
    DateTime FromDate,
    DateTime ToDate,
    IReadOnlyDictionary<string, int> OrdersByStatus,
    IReadOnlyDictionary<string, int> OrdersByPrescriptionReviewStatus);
