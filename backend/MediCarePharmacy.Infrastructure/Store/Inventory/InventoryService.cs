using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Inventory;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Inventory;

public sealed class InventoryService(IStoreDbContextFactory storeDbContextFactory) : IInventoryService
{
    private const int NearExpiryDefaultDays = 60;

    public async Task<PagedResultDto<InventoryBatchDto>> GetInventoryAsync(
        InventoryBatchQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.InventoryBatches.AsNoTracking().Include(item => item.Product).AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.BatchNumber.Contains(keyword) || (item.Product != null && item.Product.Name.Contains(keyword)));
        }

        if (request.ProductId.HasValue)
        {
            query = query.Where(item => item.ProductId == request.ProductId.Value);
        }

        if (request.IsActive.HasValue)
        {
            query = query.Where(item => item.IsActive == request.IsActive.Value);
        }

        query = ApplyStockStatusFilter(query, request.StockStatus);

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderBy(item => item.Quantity == 0)
            .ThenBy(item => item.ExpiryDate)
            .ThenBy(item => item.BatchNumber)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapBatch(item, NearExpiryDefaultDays))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<InventoryBatchDto>(items, page, pageSize, totalCount);
    }

    public async Task<InventoryBatchDto?> GetInventoryBatchAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await dbContext.InventoryBatches
            .AsNoTracking()
            .Include(item => item.Product)
            .Where(item => item.Id == id)
            .Select(item => MapBatch(item, NearExpiryDefaultDays))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<InventoryBatchDto> CreateInventoryBatchAsync(
        InventoryBatchCreateRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateRequest(request.BatchNumber, request.Quantity, request.ImportPrice, request.SellingPrice, request.ManufactureDate, request.ExpiryDate, request.LowStockThreshold);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var product = await GetExistingProductAsync(dbContext, request.ProductId, cancellationToken);

        var batchNumber = request.BatchNumber.Trim();
        await EnsureBatchNumberIsUniqueAsync(dbContext, product.Id, batchNumber, null, cancellationToken);

        var batch = new InventoryBatch
        {
            Id = Guid.NewGuid(),
            ProductId = product.Id,
            Product = product,
            BatchNumber = batchNumber,
            Quantity = request.Quantity,
            ImportPrice = request.ImportPrice,
            SellingPrice = request.SellingPrice,
            ManufactureDate = AsUtc(request.ManufactureDate),
            ExpiryDate = AsUtc(request.ExpiryDate),
            LowStockThreshold = request.LowStockThreshold,
            IsActive = true
        };

        dbContext.InventoryBatches.Add(batch);
        await dbContext.SaveChangesAsync(cancellationToken);

        return MapBatch(batch, NearExpiryDefaultDays);
    }

    public async Task<InventoryBatchDto?> UpdateInventoryBatchAsync(
        Guid id,
        InventoryBatchUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateRequest(request.BatchNumber, request.Quantity, request.ImportPrice, request.SellingPrice, request.ManufactureDate, request.ExpiryDate, request.LowStockThreshold);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var batch = await dbContext.InventoryBatches
            .Include(item => item.Product)
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (batch is null)
        {
            return null;
        }

        var batchNumber = request.BatchNumber.Trim();
        await EnsureBatchNumberIsUniqueAsync(dbContext, batch.ProductId, batchNumber, id, cancellationToken);

        batch.BatchNumber = batchNumber;
        batch.Quantity = request.Quantity;
        batch.ImportPrice = request.ImportPrice;
        batch.SellingPrice = request.SellingPrice;
        batch.ManufactureDate = AsUtc(request.ManufactureDate);
        batch.ExpiryDate = AsUtc(request.ExpiryDate);
        batch.LowStockThreshold = request.LowStockThreshold;
        batch.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);
        return MapBatch(batch, NearExpiryDefaultDays);
    }

    public async Task<bool> DeleteInventoryBatchAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var batch = await dbContext.InventoryBatches.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (batch is null)
        {
            return false;
        }

        batch.IsActive = false;
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<IReadOnlyCollection<InventoryAlertDto>> GetLowStockAsync(CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await dbContext.InventoryBatches
            .AsNoTracking()
            .Include(item => item.Product)
            .Where(item => item.IsActive && item.Quantity > 0 && item.Quantity <= item.LowStockThreshold)
            .OrderBy(item => item.Quantity)
            .ThenBy(item => item.BatchNumber)
            .Select(item => MapAlert(item, NearExpiryDefaultDays))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyCollection<InventoryAlertDto>> GetNearExpiryAsync(int days = NearExpiryDefaultDays, CancellationToken cancellationToken = default)
    {
        var safeDays = days < 1 ? NearExpiryDefaultDays : days;
        var today = DateTime.UtcNow.Date;
        var until = today.AddDays(safeDays);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await dbContext.InventoryBatches
            .AsNoTracking()
            .Include(item => item.Product)
            .Where(item => item.IsActive && item.ExpiryDate.Date >= today && item.ExpiryDate.Date <= until)
            .OrderBy(item => item.ExpiryDate)
            .ThenBy(item => item.BatchNumber)
            .Select(item => MapAlert(item, safeDays))
            .ToArrayAsync(cancellationToken);
    }

    private static async Task<Product> GetExistingProductAsync(
        Data.StoreDbContext dbContext,
        Guid productId,
        CancellationToken cancellationToken)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(item => item.Id == productId, cancellationToken);
        if (product is null)
        {
            throw new StoreDataException("ProductId does not exist in the current store database.");
        }

        return product;
    }

    private static async Task EnsureBatchNumberIsUniqueAsync(
        Data.StoreDbContext dbContext,
        Guid productId,
        string batchNumber,
        Guid? currentId,
        CancellationToken cancellationToken)
    {
        var exists = await dbContext.InventoryBatches.AnyAsync(
            item => item.ProductId == productId
                && item.BatchNumber == batchNumber
                && (!currentId.HasValue || item.Id != currentId.Value),
            cancellationToken);

        if (exists)
        {
            throw new StoreDataException($"Batch number '{batchNumber}' already exists for this product.");
        }
    }

    private static void ValidateRequest(
        string batchNumber,
        int quantity,
        decimal importPrice,
        decimal sellingPrice,
        DateTime manufactureDate,
        DateTime expiryDate,
        int lowStockThreshold)
    {
        if (string.IsNullOrWhiteSpace(batchNumber))
        {
            throw new StoreDataException("Batch number is required.");
        }

        if (quantity < 0)
        {
            throw new StoreDataException("Quantity must be greater than or equal to 0.");
        }

        if (importPrice < 0)
        {
            throw new StoreDataException("Import price must be greater than or equal to 0.");
        }

        if (sellingPrice <= 0)
        {
            throw new StoreDataException("Selling price must be greater than 0.");
        }

        if (expiryDate <= manufactureDate)
        {
            throw new StoreDataException("Expiry date must be greater than manufacture date.");
        }

        if (lowStockThreshold < 0)
        {
            throw new StoreDataException("Low stock threshold must be greater than or equal to 0.");
        }
    }

    private static InventoryBatchDto MapBatch(InventoryBatch batch, int nearExpiryDays)
    {
        return new InventoryBatchDto(
            batch.Id,
            batch.ProductId,
            batch.Product?.Name ?? string.Empty,
            batch.BatchNumber,
            batch.Quantity,
            batch.ImportPrice,
            batch.SellingPrice,
            batch.ManufactureDate,
            batch.ExpiryDate,
            batch.LowStockThreshold,
            IsLowStock(batch),
            IsNearExpiry(batch, nearExpiryDays),
            batch.IsActive,
            batch.CreatedAt,
            batch.UpdatedAt);
    }

    private static InventoryAlertDto MapAlert(InventoryBatch batch, int nearExpiryDays)
    {
        return new InventoryAlertDto(
            batch.Id,
            batch.ProductId,
            batch.Product?.Name ?? string.Empty,
            batch.BatchNumber,
            batch.Quantity,
            batch.SellingPrice,
            batch.ExpiryDate,
            batch.LowStockThreshold,
            IsLowStock(batch),
            IsNearExpiry(batch, nearExpiryDays));
    }

    private static bool IsLowStock(InventoryBatch batch)
    {
        return batch.Quantity > 0 && batch.Quantity <= batch.LowStockThreshold;
    }

    private static IQueryable<InventoryBatch> ApplyStockStatusFilter(IQueryable<InventoryBatch> query, string? stockStatus)
    {
        if (string.IsNullOrWhiteSpace(stockStatus))
        {
            return query.Where(item => item.Quantity > 0);
        }

        return stockStatus.Trim().ToLowerInvariant() switch
        {
            "all" => query,
            "instock" => query.Where(item => item.Quantity > item.LowStockThreshold),
            "lowstock" => query.Where(item => item.Quantity > 0 && item.Quantity <= item.LowStockThreshold),
            "outofstock" => query.Where(item => item.Quantity == 0),
            "available" => query.Where(item => item.Quantity > 0),
            _ => query.Where(item => item.Quantity > 0)
        };
    }

    private static bool IsNearExpiry(InventoryBatch batch, int days)
    {
        var today = DateTime.UtcNow.Date;
        var expiryDate = batch.ExpiryDate.Date;
        return expiryDate >= today && expiryDate <= today.AddDays(days);
    }

    private static DateTime AsUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
    }

    private static int NormalizePage(int page)
    {
        return page < 1 ? 1 : page;
    }

    private static int NormalizePageSize(int pageSize)
    {
        return pageSize switch
        {
            < 1 => 20,
            > 100 => 100,
            _ => pageSize
        };
    }
}
