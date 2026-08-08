using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Products;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/products")]
public class StoreProductsController(IProductService productService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetProducts([FromQuery] ProductQueryRequest request, CancellationToken cancellationToken)
    {
        var response = await productService.GetProductsAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductDto>> GetProduct(Guid id, CancellationToken cancellationToken)
    {
        var response = await productService.GetProductAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Product was not found." }) : Ok(response);
    }

    [HttpGet("by-barcode/{barcode}")]
    public async Task<ActionResult<ProductDto>> GetProductByBarcode(string barcode, CancellationToken cancellationToken)
    {
        try
        {
            var response = await productService.GetProductByBarcodeAsync(barcode, cancellationToken);
            return response is null
                ? NotFound(new { message = "No product found with this barcode." })
                : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<ProductDto>> CreateProduct(ProductCreateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await productService.CreateProductAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetProduct), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<ProductDto>> UpdateProduct(Guid id, ProductUpdateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await productService.UpdateProductAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Product was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult> DeleteProduct(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await productService.DeleteProductAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound(new { message = "Product was not found." });
    }
}
