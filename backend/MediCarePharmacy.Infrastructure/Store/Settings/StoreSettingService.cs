using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Settings;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Data;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Settings;

public sealed class StoreSettingService(
    IStoreDbContextFactory storeDbContextFactory,
    ICurrentUserService currentUserService,
    MasterDbContext masterDbContext) : IStoreSettingService
{
    public async Task<StoreSettingDto> GetAsync(CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var setting = await dbContext.StoreSettings.OrderBy(item => item.CreatedAt).FirstOrDefaultAsync(cancellationToken);
        if (setting is null)
        {
            setting = await CreateDefaultAsync(dbContext, cancellationToken);
        }

        return Map(setting);
    }

    public async Task<StoreSettingDto> UpdateAsync(
        StoreSettingUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        Validate(request);
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var setting = await dbContext.StoreSettings.OrderBy(item => item.CreatedAt).FirstOrDefaultAsync(cancellationToken)
            ?? await CreateDefaultAsync(dbContext, cancellationToken);

        setting.StoreDisplayName = request.StoreDisplayName.Trim();
        setting.StoreAddress = TrimOptional(request.StoreAddress);
        setting.StorePhoneNumber = TrimOptional(request.StorePhoneNumber);
        setting.StoreEmail = TrimOptional(request.StoreEmail);
        setting.TaxCode = TrimOptional(request.TaxCode);
        setting.LicenseNumber = TrimOptional(request.LicenseNumber);
        setting.LogoUrl = TrimOptional(request.LogoUrl);
        setting.ReceiptFooter = TrimOptional(request.ReceiptFooter);
        setting.ReceiptNote = TrimOptional(request.ReceiptNote);
        setting.LowStockDefaultThreshold = request.LowStockDefaultThreshold;
        setting.NearExpiryWarningDays = request.NearExpiryWarningDays ?? 60;

        await dbContext.SaveChangesAsync(cancellationToken);
        return Map(setting);
    }

    private async Task<StoreSetting> CreateDefaultAsync(StoreDbContext dbContext, CancellationToken cancellationToken)
    {
        var storeId = currentUserService.StoreId
            ?? throw new StoreDataException("StoreId is required to access store settings.");
        var store = await masterDbContext.Stores.AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == storeId, cancellationToken)
            ?? throw new StoreDataException("The current store could not be found.");

        var setting = new StoreSetting
        {
            Id = Guid.NewGuid(),
            StoreDisplayName = store.Name,
            StoreAddress = store.Address,
            StorePhoneNumber = store.PhoneNumber,
            NearExpiryWarningDays = 60
        };

        dbContext.StoreSettings.Add(setting);
        await dbContext.SaveChangesAsync(cancellationToken);
        return setting;
    }

    private static void Validate(StoreSettingUpdateRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.StoreDisplayName))
        {
            throw new StoreDataException("Store display name is required.");
        }

        if (request.LowStockDefaultThreshold is < 0)
        {
            throw new StoreDataException("Default low stock threshold must be greater than or equal to 0.");
        }

        if (request.NearExpiryWarningDays is <= 0)
        {
            throw new StoreDataException("Near expiry warning days must be greater than 0.");
        }
    }

    private static StoreSettingDto Map(StoreSetting setting) => new(
        setting.Id,
        setting.StoreDisplayName,
        setting.StoreAddress,
        setting.StorePhoneNumber,
        setting.StoreEmail,
        setting.TaxCode,
        setting.LicenseNumber,
        setting.LogoUrl,
        setting.ReceiptFooter,
        setting.ReceiptNote,
        setting.LowStockDefaultThreshold,
        setting.NearExpiryWarningDays,
        setting.CreatedAt,
        setting.UpdatedAt);

    private static string? TrimOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
