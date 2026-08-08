namespace MediCarePharmacy.Application.Store.Orders;

public sealed class OrderQueryRequest
{
    public string? Keyword { get; set; }
    public string? Status { get; set; }
    public string? PrescriptionReviewStatus { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
