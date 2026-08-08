using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.Products;

public interface IProductService
{
    Task<PagedResultDto<ProductDto>> GetProductsAsync(ProductQueryRequest request, CancellationToken cancellationToken = default);
    Task<ProductDto?> GetProductAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ProductDto?> GetProductByBarcodeAsync(string barcode, CancellationToken cancellationToken = default);
    Task<ProductDto> CreateProductAsync(ProductCreateRequest request, CancellationToken cancellationToken = default);
    Task<ProductDto?> UpdateProductAsync(Guid id, ProductUpdateRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteProductAsync(Guid id, CancellationToken cancellationToken = default);
}
