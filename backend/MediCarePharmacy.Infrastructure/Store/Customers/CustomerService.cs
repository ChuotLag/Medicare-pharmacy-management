using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Customers;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Customers;

public sealed class CustomerService(IStoreDbContextFactory storeDbContextFactory) : ICustomerService
{
    public async Task<PagedResultDto<CustomerDto>> GetCustomersAsync(
        CustomerQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.Customers.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.FullName.Contains(keyword)
                || (item.PhoneNumber != null && item.PhoneNumber.Contains(keyword)));
        }

        if (request.IsActive.HasValue)
        {
            query = query.Where(item => item.IsActive == request.IsActive.Value);
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(item => item.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapCustomer(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<CustomerDto>(items, page, pageSize, totalCount);
    }

    public async Task<CustomerDetailDto?> GetCustomerAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var customer = await dbContext.Customers
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (customer is null)
        {
            return null;
        }

        var orderQuery = dbContext.Orders.AsNoTracking().Where(item => item.CustomerId == id);
        var totalOrders = await orderQuery.CountAsync(cancellationToken);
        var totalSpent = await orderQuery.SumAsync(item => (decimal?)item.PaidAmount, cancellationToken) ?? 0m;
        var lastOrderAt = await orderQuery
            .OrderByDescending(item => item.CreatedAt)
            .Select(item => (DateTime?)item.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        var recentOrders = await orderQuery
            .OrderByDescending(item => item.CreatedAt)
            .Take(10)
            .Select(item => MapOrder(item))
            .ToArrayAsync(cancellationToken);

        return new CustomerDetailDto(
            customer.Id,
            customer.FullName,
            customer.PhoneNumber ?? string.Empty,
            customer.Address,
            customer.Note,
            customer.IsActive,
            customer.CreatedAt,
            customer.UpdatedAt,
            totalOrders,
            totalSpent,
            lastOrderAt,
            recentOrders);
    }

    public async Task<CustomerDto> CreateCustomerAsync(CustomerCreateRequest request, CancellationToken cancellationToken = default)
    {
        var fullName = Required(request.FullName, "Full name");
        var phoneNumber = Required(request.PhoneNumber, "Phone number");

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await EnsurePhoneNumberIsUniqueAsync(dbContext, phoneNumber, null, cancellationToken);

        var customer = new Customer
        {
            Id = Guid.NewGuid(),
            FullName = fullName,
            PhoneNumber = phoneNumber,
            Address = TrimOptional(request.Address),
            Note = TrimOptional(request.Note),
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        dbContext.Customers.Add(customer);
        await dbContext.SaveChangesAsync(cancellationToken);

        return MapCustomer(customer);
    }

    public async Task<CustomerDto?> UpdateCustomerAsync(
        Guid id,
        CustomerUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        var fullName = Required(request.FullName, "Full name");
        var phoneNumber = Required(request.PhoneNumber, "Phone number");

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var customer = await dbContext.Customers.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (customer is null)
        {
            return null;
        }

        await EnsurePhoneNumberIsUniqueAsync(dbContext, phoneNumber, id, cancellationToken);

        customer.FullName = fullName;
        customer.PhoneNumber = phoneNumber;
        customer.Address = TrimOptional(request.Address);
        customer.Note = TrimOptional(request.Note);
        customer.IsActive = request.IsActive;

        await dbContext.SaveChangesAsync(cancellationToken);
        return MapCustomer(customer);
    }

    public async Task<bool> DeleteCustomerAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var customer = await dbContext.Customers.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (customer is null)
        {
            return false;
        }

        customer.IsActive = false;
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<PagedResultDto<CustomerOrderHistoryDto>?> GetCustomerOrdersAsync(
        Guid id,
        CustomerOrderHistoryQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var exists = await dbContext.Customers.AsNoTracking().AnyAsync(item => item.Id == id, cancellationToken);
        if (!exists)
        {
            return null;
        }

        var query = dbContext.Orders.AsNoTracking().Where(item => item.CustomerId == id);
        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(item => item.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapOrder(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<CustomerOrderHistoryDto>(items, page, pageSize, totalCount);
    }

    private static async Task EnsurePhoneNumberIsUniqueAsync(
        Data.StoreDbContext dbContext,
        string phoneNumber,
        Guid? currentId,
        CancellationToken cancellationToken)
    {
        var exists = await dbContext.Customers.AnyAsync(
            item => item.PhoneNumber == phoneNumber && (!currentId.HasValue || item.Id != currentId.Value),
            cancellationToken);

        if (exists)
        {
            throw new StoreDataException($"Phone number '{phoneNumber}' already exists.");
        }
    }

    private static CustomerDto MapCustomer(Customer customer)
    {
        return new CustomerDto(
            customer.Id,
            customer.FullName,
            customer.PhoneNumber ?? string.Empty,
            customer.Address,
            customer.Note,
            customer.IsActive,
            customer.CreatedAt,
            customer.UpdatedAt);
    }

    private static CustomerOrderHistoryDto MapOrder(Order order)
    {
        return new CustomerOrderHistoryDto(
            order.Id,
            order.OrderCode,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            order.TotalAmount,
            order.PaidAmount,
            order.CreatedAt,
            order.CompletedAt);
    }

    private static string Required(string? value, string fieldName)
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
