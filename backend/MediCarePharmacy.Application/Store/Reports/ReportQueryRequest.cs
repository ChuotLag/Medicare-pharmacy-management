namespace MediCarePharmacy.Application.Store.Reports;

public sealed class ReportQueryRequest
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
}
