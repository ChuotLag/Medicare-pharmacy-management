namespace MediCarePharmacy.Application.Store.Settings;

public sealed record StoreSettingUpdateRequest(
    string StoreDisplayName,
    string? StoreAddress,
    string? StorePhoneNumber,
    string? StoreEmail,
    string? TaxCode,
    string? LicenseNumber,
    string? LogoUrl,
    string? ReceiptFooter,
    string? ReceiptNote,
    int? LowStockDefaultThreshold,
    int? NearExpiryWarningDays);
