using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Products;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Products;

public sealed class ProductService(IStoreDbContextFactory storeDbContextFactory) : IProductService
{
    public async Task<PagedResultDto<ProductDto>> GetProductsAsync(
        ProductQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.Products.AsNoTracking().Include(item => item.Category).AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.Name.Contains(keyword)
                || (item.Description != null && item.Description.Contains(keyword))
                || (item.Barcode != null && item.Barcode.Contains(keyword)));
        }

        if (request.CategoryId.HasValue)
        {
            query = query.Where(item => item.CategoryId == request.CategoryId.Value);
        }

        if (request.IsActive.HasValue)
        {
            query = query.Where(item => item.IsActive == request.IsActive.Value);
        }

        if (request.IsPrescriptionRequired.HasValue)
        {
            query = query.Where(item => item.IsPrescriptionRequired == request.IsPrescriptionRequired.Value);
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderBy(item => item.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapProduct(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<ProductDto>(items, page, pageSize, totalCount);
    }

    public async Task<ProductDto?> GetProductAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await dbContext.Products
            .AsNoTracking()
            .Include(item => item.Category)
            .Where(item => item.Id == id)
            .Select(item => MapProduct(item))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<ProductDto?> GetProductByBarcodeAsync(string barcode, CancellationToken cancellationToken = default)
    {
        var normalizedBarcode = Required(barcode, "Barcode");
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        var product = await dbContext.Products
            .AsNoTracking()
            .Include(item => item.Category)
            .Where(item => item.Barcode == normalizedBarcode)
            .Select(item => MapProduct(item))
            .FirstOrDefaultAsync(cancellationToken);

        if (product is null)
        {
            return null;
        }

        if (!product.IsActive)
        {
            throw new StoreDataException("Product with this barcode is inactive.");
        }

        return product;
    }

    public async Task<ProductDto> CreateProductAsync(ProductCreateRequest request, CancellationToken cancellationToken = default)
    {
        var name = Required(request.Name, "Product name");
        var barcode = TrimOptional(request.Barcode);
        ValidatePrice(request.Price);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var category = await GetExistingCategoryAsync(dbContext, request.CategoryId, cancellationToken);
        await EnsureBarcodeIsUniqueAsync(dbContext, barcode, null, cancellationToken);

        var product = new Product
        {
            Id = Guid.NewGuid(),
            Name = name,
            Description = TrimOptional(request.Description),
            Price = request.Price,
            ImageUrl = TrimOptional(request.ImageUrl),
            Barcode = barcode,
            CategoryId = category.Id,
            Category = category,
            IsActive = request.IsActive,
            IsPrescriptionRequired = request.IsPrescriptionRequired
        };

        dbContext.Products.Add(product);
        await dbContext.SaveChangesAsync(cancellationToken);

        return MapProduct(product);
    }

    public async Task<ProductDto?> UpdateProductAsync(
        Guid id,
        ProductUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        var name = Required(request.Name, "Product name");
        var barcode = TrimOptional(request.Barcode);
        ValidatePrice(request.Price);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var product = await dbContext.Products.Include(item => item.Category).FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (product is null)
        {
            return null;
        }

        var category = await GetExistingCategoryAsync(dbContext, request.CategoryId, cancellationToken);
        await EnsureBarcodeIsUniqueAsync(dbContext, barcode, id, cancellationToken);

        product.Name = name;
        product.Description = TrimOptional(request.Description);
        product.Price = request.Price;
        product.ImageUrl = TrimOptional(request.ImageUrl);
        product.Barcode = barcode;
        product.CategoryId = category.Id;
        product.Category = category;
        product.IsActive = request.IsActive;
        product.IsPrescriptionRequired = request.IsPrescriptionRequired;

        await dbContext.SaveChangesAsync(cancellationToken);
        return MapProduct(product);
    }

    public async Task<bool> DeleteProductAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var product = await dbContext.Products.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (product is null)
        {
            return false;
        }

        product.IsActive = false;
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static async Task<Category> GetExistingCategoryAsync(
        Data.StoreDbContext dbContext,
        Guid categoryId,
        CancellationToken cancellationToken)
    {
        var category = await dbContext.Categories.FirstOrDefaultAsync(item => item.Id == categoryId, cancellationToken);
        if (category is null)
        {
            throw new StoreDataException("CategoryId does not exist in the current store database.");
        }

        return category;
    }

    private static async Task EnsureBarcodeIsUniqueAsync(
        Data.StoreDbContext dbContext,
        string? barcode,
        Guid? currentProductId,
        CancellationToken cancellationToken)
    {
        if (barcode is null)
        {
            return;
        }

        var exists = await dbContext.Products.AnyAsync(
            item => item.Barcode == barcode && (!currentProductId.HasValue || item.Id != currentProductId.Value),
            cancellationToken);

        if (exists)
        {
            throw new StoreDataException("Barcode already exists.");
        }
    }

    private static ProductDto MapProduct(Product product)
    {
        return new ProductDto(
            product.Id,
            product.Name,
            product.Description,
            product.Price,
            product.ImageUrl,
            product.Barcode,
            product.CategoryId,
            product.Category?.Name ?? string.Empty,
            product.IsActive,
            product.IsPrescriptionRequired,
            product.CreatedAt,
            product.UpdatedAt);
    }

    private static void ValidatePrice(decimal price)
    {
        if (price < 0)
        {
            throw new StoreDataException("Product price must be greater than or equal to 0.");
        }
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

    private static string Required(string value, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new StoreDataException($"{fieldName} is required.");
        }

        return value.Trim();
    }

    private static string? TrimOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
