using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Categories;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Categories;

public sealed class CategoryService(IStoreDbContextFactory storeDbContextFactory) : ICategoryService
{
    public async Task<PagedResultDto<CategoryDto>> GetCategoriesAsync(
        CategoryQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.Categories.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.Name.Contains(keyword) || (item.Description != null && item.Description.Contains(keyword)));
        }

        if (request.IsActive.HasValue)
        {
            query = query.Where(item => item.IsActive == request.IsActive.Value);
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderBy(item => item.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapCategory(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<CategoryDto>(items, page, pageSize, totalCount);
    }

    public async Task<CategoryDto?> GetCategoryAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        return await dbContext.Categories
            .AsNoTracking()
            .Where(item => item.Id == id)
            .Select(item => MapCategory(item))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<CategoryDto> CreateCategoryAsync(CategoryCreateRequest request, CancellationToken cancellationToken = default)
    {
        var name = Required(request.Name, "Category name");

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await EnsureNameIsUniqueAsync(dbContext, name, null, cancellationToken);

        var category = new Category
        {
            Id = Guid.NewGuid(),
            Name = name,
            Description = TrimOptional(request.Description),
            ImageUrl = TrimOptional(request.ImageUrl),
            IsActive = request.IsActive
        };

        dbContext.Categories.Add(category);
        await dbContext.SaveChangesAsync(cancellationToken);

        return MapCategory(category);
    }

    public async Task<CategoryDto?> UpdateCategoryAsync(
        Guid id,
        CategoryUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        var name = Required(request.Name, "Category name");

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var category = await dbContext.Categories.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (category is null)
        {
            return null;
        }

        await EnsureNameIsUniqueAsync(dbContext, name, id, cancellationToken);

        category.Name = name;
        category.Description = TrimOptional(request.Description);
        category.ImageUrl = TrimOptional(request.ImageUrl);
        category.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);
        return MapCategory(category);
    }

    public async Task<bool> DeleteCategoryAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var category = await dbContext.Categories.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (category is null)
        {
            return false;
        }

        category.IsActive = false;
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static async Task EnsureNameIsUniqueAsync(
        Data.StoreDbContext dbContext,
        string name,
        Guid? currentId,
        CancellationToken cancellationToken)
    {
        var exists = await dbContext.Categories.AnyAsync(
            item => item.Name == name && (!currentId.HasValue || item.Id != currentId.Value),
            cancellationToken);

        if (exists)
        {
            throw new StoreDataException($"Category name '{name}' already exists.");
        }
    }

    private static CategoryDto MapCategory(Category category)
    {
        return new CategoryDto(
            category.Id,
            category.Name,
            category.Description,
            category.ImageUrl,
            category.IsActive,
            category.CreatedAt,
            category.UpdatedAt);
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
