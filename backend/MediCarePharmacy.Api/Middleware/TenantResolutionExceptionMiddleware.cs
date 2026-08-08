using MediCarePharmacy.Application.Tenancy;

namespace MediCarePharmacy.Api.Middleware;

public sealed class TenantResolutionExceptionMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (TenantResolutionException exception)
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            context.Response.ContentType = "application/json";

            await context.Response.WriteAsJsonAsync(new
            {
                message = exception.Message
            });
        }
    }
}
