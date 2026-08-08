namespace MediCarePharmacy.Application.Store.Settings;

public sealed record StoreSettingDto(
    Guid Id,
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
    int NearExpiryWarningDays,
    DateTime CreatedAt,
    DateTime UpdatedAt);
