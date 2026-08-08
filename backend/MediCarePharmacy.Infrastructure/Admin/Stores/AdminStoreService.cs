using System.Text.RegularExpressions;
using MediCarePharmacy.Application.Admin.Stores;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using MediCarePharmacy.Infrastructure.Auth;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using MasterStore = MediCarePharmacy.Domain.MasterEntities.Store;

namespace MediCarePharmacy.Infrastructure.Admin.Stores;

public sealed partial class AdminStoreService(
    MasterDbContext masterDbContext,
    IPasswordHasher passwordHasher) : IAdminStoreService
{
    public async Task<CreateAdminStoreResponse> CreateStoreAsync(
        CreateAdminStoreRequest request,
        CancellationToken cancellationToken = default)
    {
        var storeName = Required(request.StoreName, "Store name");
        var storeCode = NormalizeStoreCode(request.StoreCode);
        var ownerFullName = Required(request.OwnerFullName, "Owner full name");
        var ownerEmail = Required(request.OwnerEmail, "Owner email").ToLowerInvariant();
        var ownerPassword = Required(request.OwnerPassword, "Owner password");

        if (await masterDbContext.Stores.AnyAsync(store => store.Code == storeCode, cancellationToken))
        {
            throw new AdminStoreException($"Store code '{storeCode}' already exists.");
        }

        if (await masterDbContext.Users.AnyAsync(user => user.Email.ToLower() == ownerEmail, cancellationToken))
        {
            throw new AdminStoreException($"Owner email '{ownerEmail}' already exists.");
        }

        var storeOwnerRole = await masterDbContext.Roles
            .SingleAsync(role => role.Name == SystemRoleName.StoreOwner, cancellationToken);

        var databaseName = $"MediCarePharmacy_Store_{storeCode}";
        var connectionString = CreateDevelopmentStoreConnectionString(databaseName);

        await using var transaction = await masterDbContext.Database.BeginTransactionAsync(cancellationToken);

        var store = new MasterStore
        {
            Id = Guid.NewGuid(),
            Name = storeName,
            Code = storeCode,
            Address = TrimOptional(request.Address),
            PhoneNumber = TrimOptional(request.PhoneNumber),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var owner = new User
        {
            Id = Guid.NewGuid(),
            RoleId = storeOwnerRole.Id,
            FullName = ownerFullName,
            Email = ownerEmail,
            PasswordHash = passwordHasher.Hash(ownerPassword),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        masterDbContext.Stores.Add(store);
        masterDbContext.Users.Add(owner);
        masterDbContext.TenantConnectionStrings.Add(new TenantConnectionString
        {
            Id = Guid.NewGuid(),
            StoreId = store.Id,
            ConnectionString = connectionString,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        });
        masterDbContext.UserStores.Add(new UserStore
        {
            UserId = owner.Id,
            StoreId = store.Id,
            IsDefault = true,
            AssignedAt = DateTimeOffset.UtcNow
        });

        await masterDbContext.SaveChangesAsync(cancellationToken);
        await StoreDatabaseMigrator.MigrateOrRepairAsync(connectionString, cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new CreateAdminStoreResponse(
            store.Id,
            store.Name,
            store.Code,
            owner.Id,
            owner.Email,
            databaseName);
    }

    public async Task<IReadOnlyCollection<AdminStoreDetailResponse>> GetStoresAsync(CancellationToken cancellationToken = default)
    {
        var stores = await masterDbContext.Stores
            .AsNoTracking()
            .Include(store => store.TenantConnectionString)
            .OrderBy(store => store.Name)
            .ToListAsync(cancellationToken);

        var storeIds = stores.Select(store => store.Id).ToArray();
        var owners = await GetStoreOwnersAsync(storeIds, cancellationToken);

        return stores
            .Select(store => MapStore(store, owners.GetValueOrDefault(store.Id)))
            .ToArray();
    }

    public async Task<AdminStoreDetailResponse?> GetStoreAsync(Guid storeId, CancellationToken cancellationToken = default)
    {
        var store = await masterDbContext.Stores
            .AsNoTracking()
            .Include(item => item.TenantConnectionString)
            .FirstOrDefaultAsync(item => item.Id == storeId, cancellationToken);

        if (store is null)
        {
            return null;
        }

        var owners = await GetStoreOwnersAsync([storeId], cancellationToken);
        return MapStore(store, owners.GetValueOrDefault(store.Id));
    }

    private async Task<Dictionary<Guid, AdminStoreOwnerResponse>> GetStoreOwnersAsync(
        IReadOnlyCollection<Guid> storeIds,
        CancellationToken cancellationToken)
    {
        return await masterDbContext.UserStores
            .AsNoTracking()
            .Where(userStore => storeIds.Contains(userStore.StoreId)
                && userStore.User != null
                && userStore.User.Role != null
                && userStore.User.Role.Name == SystemRoleName.StoreOwner)
            .Select(userStore => new
            {
                userStore.StoreId,
                Owner = new AdminStoreOwnerResponse(
                    userStore.User!.Id,
                    userStore.User.FullName,
                    userStore.User.Email)
            })
            .GroupBy(item => item.StoreId)
            .ToDictionaryAsync(
                group => group.Key,
                group => group.Select(item => item.Owner).First(),
                cancellationToken);
    }

    private static AdminStoreDetailResponse MapStore(MasterStore store, AdminStoreOwnerResponse? owner)
    {
        return new AdminStoreDetailResponse(
            store.Id,
            store.Name,
            store.Code,
            store.Address,
            store.PhoneNumber,
            store.IsActive,
            ExtractDatabaseName(store.TenantConnectionString?.ConnectionString),
            owner);
    }

    private static string Required(string value, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new AdminStoreException($"{fieldName} is required.");
        }

        return value.Trim();
    }

    private static string? TrimOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static string NormalizeStoreCode(string storeCode)
    {
        var normalized = Required(storeCode, "Store code").ToUpperInvariant();
        normalized = StoreCodePattern().Replace(normalized, "_");
        normalized = normalized.Trim('_');

        if (string.IsNullOrWhiteSpace(normalized))
        {
            throw new AdminStoreException("Store code must contain at least one letter or number.");
        }

        return normalized;
    }

    private static string CreateDevelopmentStoreConnectionString(string databaseName)
    {
        return $"Server=(localdb)\\MSSQLLocalDB;Database={databaseName};Trusted_Connection=True;TrustServerCertificate=True;";
    }

    private static string? ExtractDatabaseName(string? connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return null;
        }

        return connectionString
            .Split(';', StringSplitOptions.RemoveEmptyEntries)
            .Select(part => part.Split('=', 2))
            .Where(parts => parts.Length == 2)
            .FirstOrDefault(parts => string.Equals(parts[0].Trim(), "Database", StringComparison.OrdinalIgnoreCase))?[1]
            .Trim();
    }

    [GeneratedRegex("[^A-Z0-9_]+")]
    private static partial Regex StoreCodePattern();
}
