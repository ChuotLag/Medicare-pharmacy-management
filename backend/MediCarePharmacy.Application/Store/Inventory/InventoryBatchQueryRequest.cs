namespace MediCarePharmacy.Application.Store.Inventory;

public sealed class InventoryBatchQueryRequest
{
    public string? Keyword { get; set; }
    public Guid? ProductId { get; set; }
    public bool? IsActive { get; set; }
    public string? StockStatus { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
