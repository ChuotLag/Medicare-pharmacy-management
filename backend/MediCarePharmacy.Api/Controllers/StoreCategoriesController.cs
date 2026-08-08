using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Categories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCarePharmacy.Api.Controllers;

[ApiController]
[Authorize(Roles = "StoreOwner,StoreStaff")]
[Route("api/store/categories")]
public class StoreCategoriesController(ICategoryService categoryService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult> GetCategories([FromQuery] CategoryQueryRequest request, CancellationToken cancellationToken)
    {
        var response = await categoryService.GetCategoriesAsync(request, cancellationToken);
        return Ok(response);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CategoryDto>> GetCategory(Guid id, CancellationToken cancellationToken)
    {
        var response = await categoryService.GetCategoryAsync(id, cancellationToken);
        return response is null ? NotFound(new { message = "Category was not found." }) : Ok(response);
    }

    [HttpPost]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<CategoryDto>> CreateCategory(CategoryCreateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await categoryService.CreateCategoryAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetCategory), new { id = response.Id }, response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult<CategoryDto>> UpdateCategory(Guid id, CategoryUpdateRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var response = await categoryService.UpdateCategoryAsync(id, request, cancellationToken);
            return response is null ? NotFound(new { message = "Category was not found." }) : Ok(response);
        }
        catch (StoreDataException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "StoreOwner")]
    public async Task<ActionResult> DeleteCategory(Guid id, CancellationToken cancellationToken)
    {
        var deleted = await categoryService.DeleteCategoryAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound(new { message = "Category was not found." });
    }
}
