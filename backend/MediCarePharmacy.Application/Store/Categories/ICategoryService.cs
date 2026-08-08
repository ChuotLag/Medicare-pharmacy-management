using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.Categories;

public interface ICategoryService
{
    Task<PagedResultDto<CategoryDto>> GetCategoriesAsync(CategoryQueryRequest request, CancellationToken cancellationToken = default);
    Task<CategoryDto?> GetCategoryAsync(Guid id, CancellationToken cancellationToken = default);
    Task<CategoryDto> CreateCategoryAsync(CategoryCreateRequest request, CancellationToken cancellationToken = default);
    Task<CategoryDto?> UpdateCategoryAsync(Guid id, CategoryUpdateRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteCategoryAsync(Guid id, CancellationToken cancellationToken = default);
}
