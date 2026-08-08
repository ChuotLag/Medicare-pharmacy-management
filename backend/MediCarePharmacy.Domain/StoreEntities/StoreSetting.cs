namespace MediCarePharmacy.Domain.StoreEntities;

public class StoreSetting
{
    public Guid Id { get; set; }
    public string StoreDisplayName { get; set; } = string.Empty;
    public string? StoreAddress { get; set; }
    public string? StorePhoneNumber { get; set; }
    public string? StoreEmail { get; set; }
    public string? TaxCode { get; set; }
    public string? LicenseNumber { get; set; }
    public string? LogoUrl { get; set; }
    public string? ReceiptFooter { get; set; }
    public string? ReceiptNote { get; set; }
    public int? LowStockDefaultThreshold { get; set; }
    public int NearExpiryWarningDays { get; set; } = 60;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
