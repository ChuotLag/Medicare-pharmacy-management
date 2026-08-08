using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.ElectronicInvoices;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.ElectronicInvoices;

public sealed class ElectronicInvoiceService(IStoreDbContextFactory storeDbContextFactory) : IElectronicInvoiceService
{
    private const string DraftStatus = "Draft";
    private const string IssuedStatus = "Issued";
    private const string CancelledStatus = "Cancelled";

    public async Task<PagedResultDto<ElectronicInvoiceDto>> GetInvoicesAsync(
        ElectronicInvoiceQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.ElectronicInvoices
            .AsNoTracking()
            .Include(item => item.Order)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.InvoiceNumber.Contains(keyword)
                || (item.InvoiceCode != null && item.InvoiceCode.Contains(keyword))
                || (item.Order != null && item.Order.OrderCode.Contains(keyword))
                || (item.Order != null && item.Order.CustomerName.Contains(keyword))
                || (item.Order != null && item.Order.CustomerPhone != null && item.Order.CustomerPhone.Contains(keyword)));
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            var status = NormalizeStatus(request.Status);
            query = query.Where(item => item.Status == status);
        }

        if (request.DateFrom.HasValue)
        {
            var dateFrom = request.DateFrom.Value;
            query = query.Where(item => item.CreatedAt >= dateFrom);
        }

        if (request.DateTo.HasValue)
        {
            var dateTo = request.DateTo.Value;
            query = query.Where(item => item.CreatedAt <= dateTo);
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(item => item.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapInvoice(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<ElectronicInvoiceDto>(items, page, pageSize, totalCount);
    }

    public async Task<ElectronicInvoiceDetailDto?> GetInvoiceAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var invoice = await LoadDetailQuery(dbContext)
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        return invoice is null ? null : MapDetail(invoice);
    }

    public async Task<ElectronicInvoiceDetailDto?> GetInvoiceByOrderAsync(Guid orderId, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var invoice = await LoadDetailQuery(dbContext)
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.OrderId == orderId, cancellationToken);

        return invoice is null ? null : MapDetail(invoice);
    }

    public async Task<ElectronicInvoiceDetailDto> CreateInvoiceAsync(
        ElectronicInvoiceCreateRequest request,
        CancellationToken cancellationToken = default)
    {
        var invoiceNumber = Required(request.InvoiceNumber, "Invoice number");
        var invoiceCode = Required(request.InvoiceCode, "Invoice code");
        var providerName = Required(request.ProviderName, "Provider name");
        var status = string.IsNullOrWhiteSpace(request.Status) ? IssuedStatus : NormalizeStatus(request.Status);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var order = await dbContext.Orders
            .FirstOrDefaultAsync(item => item.Id == request.OrderId, cancellationToken);

        if (order is null)
        {
            throw new StoreDataException("OrderId does not exist in the current store database.");
        }

        if (order.Status != OrderStatus.Completed)
        {
            throw new StoreDataException("Electronic invoices can only be created for Completed orders.");
        }

        if (await dbContext.ElectronicInvoices.AnyAsync(item => item.OrderId == order.Id, cancellationToken))
        {
            throw new StoreDataException("This order already has an electronic invoice.");
        }

        await EnsureInvoiceNumberIsUniqueAsync(dbContext, invoiceNumber, null, cancellationToken);

        var invoice = new ElectronicInvoice
        {
            Id = Guid.NewGuid(),
            OrderId = order.Id,
            InvoiceNumber = invoiceNumber,
            InvoiceCode = invoiceCode,
            ProviderName = providerName,
            InvoiceUrl = TrimOptional(request.InvoiceUrl),
            IssuedAt = request.IssuedAt ?? DateTime.UtcNow,
            Status = status,
            RawResponseJson = TrimOptional(request.RawResponseJson),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        dbContext.ElectronicInvoices.Add(invoice);
        await dbContext.SaveChangesAsync(cancellationToken);

        var created = await LoadDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == invoice.Id, cancellationToken);
        return MapDetail(created);
    }

    public async Task<ElectronicInvoiceDetailDto?> UpdateInvoiceAsync(
        Guid id,
        ElectronicInvoiceUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        var invoiceNumber = Required(request.InvoiceNumber, "Invoice number");
        var invoiceCode = Required(request.InvoiceCode, "Invoice code");
        var providerName = Required(request.ProviderName, "Provider name");
        var status = NormalizeStatus(request.Status);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var invoice = await dbContext.ElectronicInvoices.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (invoice is null)
        {
            return null;
        }

        await EnsureInvoiceNumberIsUniqueAsync(dbContext, invoiceNumber, id, cancellationToken);

        invoice.InvoiceNumber = invoiceNumber;
        invoice.InvoiceCode = invoiceCode;
        invoice.ProviderName = providerName;
        invoice.InvoiceUrl = TrimOptional(request.InvoiceUrl);
        invoice.IssuedAt = request.IssuedAt;
        invoice.Status = status;
        invoice.RawResponseJson = TrimOptional(request.RawResponseJson);
        invoice.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(cancellationToken);

        var updated = await LoadDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == id, cancellationToken);
        return MapDetail(updated);
    }

    public async Task<ElectronicInvoiceDetailDto?> CancelInvoiceAsync(
        Guid id,
        ElectronicInvoiceCancelRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var invoice = await dbContext.ElectronicInvoices.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (invoice is null)
        {
            return null;
        }

        invoice.Status = CancelledStatus;
        invoice.Note = TrimOptional(request.Reason);
        invoice.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(cancellationToken);

        var cancelled = await LoadDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == id, cancellationToken);
        return MapDetail(cancelled);
    }

    private static IQueryable<ElectronicInvoice> LoadDetailQuery(Data.StoreDbContext dbContext)
    {
        return dbContext.ElectronicInvoices
            .Include(item => item.Order)
            .ThenInclude(item => item!.Items);
    }

    private static async Task EnsureInvoiceNumberIsUniqueAsync(
        Data.StoreDbContext dbContext,
        string invoiceNumber,
        Guid? currentId,
        CancellationToken cancellationToken)
    {
        var exists = await dbContext.ElectronicInvoices.AnyAsync(
            item => item.InvoiceNumber == invoiceNumber && (!currentId.HasValue || item.Id != currentId.Value),
            cancellationToken);

        if (exists)
        {
            throw new StoreDataException($"Invoice number '{invoiceNumber}' already exists.");
        }
    }

    private static ElectronicInvoiceDto MapInvoice(ElectronicInvoice invoice)
    {
        return new ElectronicInvoiceDto(
            invoice.Id,
            invoice.OrderId,
            invoice.Order?.OrderCode ?? string.Empty,
            invoice.Order?.CustomerName,
            invoice.Order?.CustomerPhone,
            invoice.Order?.TotalAmount ?? 0m,
            invoice.InvoiceNumber,
            invoice.InvoiceCode,
            invoice.ProviderName,
            invoice.InvoiceUrl,
            invoice.IssuedAt,
            invoice.Status,
            invoice.CreatedAt,
            invoice.UpdatedAt);
    }

    private static ElectronicInvoiceDetailDto MapDetail(ElectronicInvoice invoice)
    {
        var order = invoice.Order ?? throw new StoreDataException("Invoice order was not found in the store database.");

        return new ElectronicInvoiceDetailDto(
            invoice.Id,
            invoice.OrderId,
            order.OrderCode,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerAddress,
            order.TotalAmount,
            order.PaidAmount,
            invoice.InvoiceNumber,
            invoice.InvoiceCode,
            invoice.ProviderName,
            invoice.InvoiceUrl,
            invoice.IssuedAt,
            invoice.Status,
            invoice.Note,
            invoice.RawResponseJson,
            invoice.CreatedAt,
            invoice.UpdatedAt,
            order.Items.Select(item => new ElectronicInvoiceOrderItemDto(
                item.Id,
                item.ProductId,
                item.ProductName,
                item.Quantity,
                item.UnitPrice,
                item.TotalPrice,
                item.IsPrescriptionRequired)).ToArray());
    }

    private static string NormalizeStatus(string? value)
    {
        var status = Required(value, "Invoice status");
        if (string.Equals(status, DraftStatus, StringComparison.OrdinalIgnoreCase))
        {
            return DraftStatus;
        }

        if (string.Equals(status, IssuedStatus, StringComparison.OrdinalIgnoreCase))
        {
            return IssuedStatus;
        }

        if (string.Equals(status, CancelledStatus, StringComparison.OrdinalIgnoreCase))
        {
            return CancelledStatus;
        }

        throw new StoreDataException("Invoice status must be Draft, Issued, or Cancelled.");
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
