using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Application.Store.Orders;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Data;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Store.Orders;

public sealed class OrderService(
    IStoreDbContextFactory storeDbContextFactory,
    ICurrentUserService currentUserService,
    MasterDbContext masterDbContext) : IOrderService
{
    private const string WalkInCustomerName = "Khách vãng lai";
    private const string NewCustomerName = "Khách hàng mới";

    public async Task<PagedResultDto<OrderDto>> GetOrdersAsync(OrderQueryRequest request, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var query = dbContext.Orders.AsNoTracking().Include(item => item.Customer).AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.OrderCode.Contains(keyword)
                || item.CustomerName.Contains(keyword)
                || (item.CustomerPhone != null && item.CustomerPhone.Contains(keyword)));
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            var status = ParseOrderStatus(request.Status);
            query = query.Where(item => item.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(request.PrescriptionReviewStatus))
        {
            var reviewStatus = ParsePrescriptionReviewStatus(request.PrescriptionReviewStatus);
            query = query.Where(item => item.PrescriptionReviewStatus == reviewStatus);
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(item => item.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(item => MapOrder(item))
            .ToArrayAsync(cancellationToken);

        return new PagedResultDto<OrderDto>(items, page, pageSize, totalCount);
    }

    public async Task<OrderDetailDto?> GetOrderAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        var order = await LoadOrderDetailQuery(dbContext)
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        return order is null ? null : MapOrderDetail(order);
    }

    public async Task<OrderDetailDto> CreateOrderAsync(OrderCreateRequest request, CancellationToken cancellationToken = default)
    {
        ValidateItems(request.Items);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var customerSnapshot = await ResolveCustomerSnapshotAsync(
            dbContext,
            request.CustomerId,
            request.CustomerName,
            request.CustomerPhone,
            request.CustomerAddress,
            request.CustomerNote,
            cancellationToken);

        var order = new Order
        {
            Id = Guid.NewGuid(),
            CustomerId = customerSnapshot.CustomerId,
            Customer = customerSnapshot.Customer,
            CustomerName = customerSnapshot.CustomerName,
            CustomerPhone = customerSnapshot.CustomerPhone,
            CustomerAddress = customerSnapshot.CustomerAddress,
            OrderCode = await GenerateOrderCodeAsync(dbContext, cancellationToken),
            Status = OrderStatus.Draft,
            PrescriptionReviewStatus = PrescriptionReviewStatus.NotRequired,
            Note = TrimOptional(request.Note),
            PatientClinicalNote = TrimOptional(request.PatientClinicalNote),
            CreatedByUserId = GetCurrentUserId(),
            CreatedAt = DateTime.UtcNow
        };

        var orderItems = await BuildOrderItemsAsync(dbContext, order.Id, request.Items, cancellationToken);
        foreach (var item in orderItems)
        {
            order.Items.Add(item);
        }

        order.TotalAmount = order.Items.Sum(item => item.TotalPrice);
        dbContext.Orders.Add(order);

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var createdOrder = await LoadOrderDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == order.Id, cancellationToken);
        return MapOrderDetail(createdOrder);
    }

    public async Task<OrderDetailDto?> UpdateOrderAsync(Guid id, OrderUpdateRequest request, CancellationToken cancellationToken = default)
    {
        ValidateItems(request.Items);

        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var order = await LoadOrderDetailQuery(dbContext).FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (order is null)
        {
            return null;
        }

        ValidateOrderCanBeUpdated(order);

        var customerSnapshot = await ResolveCustomerSnapshotAsync(
            dbContext,
            request.CustomerId,
            request.CustomerName,
            request.CustomerPhone,
            request.CustomerAddress,
            request.CustomerNote,
            cancellationToken);

        order.CustomerId = customerSnapshot.CustomerId;
        order.Customer = customerSnapshot.Customer;
        order.CustomerName = customerSnapshot.CustomerName;
        order.CustomerPhone = customerSnapshot.CustomerPhone;
        order.CustomerAddress = customerSnapshot.CustomerAddress;
        order.Note = TrimOptional(request.Note);
        order.PatientClinicalNote = TrimOptional(request.PatientClinicalNote);

        await ReplaceTrackedOrderItemsAsync(dbContext, order, request.Items, cancellationToken);

        Prescription? prescriptionForQueue = null;
        var shouldMarkQueueNotRequired = false;
        if (order.Status == OrderStatus.Pending)
        {
            var hasPrescriptionItems = order.Items.Any(item => item.IsPrescriptionRequired);
            if (hasPrescriptionItems)
            {
                order.PrescriptionReviewStatus = PrescriptionReviewStatus.PendingDoctorApproval;
                prescriptionForQueue = await SyncPendingPrescriptionAsync(dbContext, order, cancellationToken);
            }
            else
            {
                order.PrescriptionReviewStatus = PrescriptionReviewStatus.NotRequired;
                shouldMarkQueueNotRequired = order.Prescription is not null;
                if (order.Prescription is not null)
                {
                    ClearPrescriptionItems(dbContext, order.Prescription);
                }

                MarkPrescriptionNotRequired(order.Prescription);
            }
        }

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new StoreDataException("Order could not be updated because it was modified or deleted. Reload the order and try again.");
        }

        await transaction.CommitAsync(cancellationToken);

        var storeId = currentUserService.StoreId;
        if (prescriptionForQueue is not null)
        {
            if (!storeId.HasValue)
            {
                throw new StoreDataException("A storeId claim is required to update prescription-required orders.");
            }

            await EnsurePrescriptionReviewQueuePendingAsync(storeId.Value, order.Id, prescriptionForQueue.Id, cancellationToken);
        }
        else if (shouldMarkQueueNotRequired)
        {
            if (!storeId.HasValue)
            {
                throw new StoreDataException("A storeId claim is required to update prescription review queue items.");
            }

            await MarkPrescriptionReviewQueueNotRequiredAsync(storeId.Value, order.Id, cancellationToken);
        }

        var updatedOrder = await LoadOrderDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == id, cancellationToken);
        return MapOrderDetail(updatedOrder);
    }

    public async Task<OrderSubmitResponse?> SubmitOrderAsync(Guid id, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var order = await dbContext.Orders
            .Include(item => item.Items)
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (order is null)
        {
            return null;
        }

        if (order.Status != OrderStatus.Draft)
        {
            throw new StoreDataException("Only Draft orders can be submitted.");
        }

        if (order.Items.Count == 0)
        {
            throw new StoreDataException("Order must contain at least one item before submit.");
        }

        order.Status = OrderStatus.Pending;
        var prescriptionItems = order.Items.Where(item => item.IsPrescriptionRequired).ToArray();
        Prescription? prescription = null;

        if (prescriptionItems.Length == 0)
        {
            order.PrescriptionReviewStatus = PrescriptionReviewStatus.NotRequired;
        }
        else
        {
            var storeId = currentUserService.StoreId
                ?? throw new StoreDataException("A storeId claim is required to submit prescription-required orders.");

            order.PrescriptionReviewStatus = PrescriptionReviewStatus.PendingDoctorApproval;
            prescription = new Prescription
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                CustomerId = order.CustomerId,
                ReviewStatus = PrescriptionReviewStatus.PendingDoctorApproval,
                CreatedAt = DateTime.UtcNow
            };

            dbContext.Prescriptions.Add(prescription);

            var newPrescriptionItems = prescriptionItems.Select(item => new PrescriptionItem
            {
                Id = Guid.NewGuid(),
                PrescriptionId = prescription.Id,
                ProductId = item.ProductId,
                ProductName = item.ProductName,
                Quantity = item.Quantity
            }).ToArray();

            dbContext.PrescriptionItems.AddRange(newPrescriptionItems);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        if (prescription is not null)
        {
            var storeId = currentUserService.StoreId
                ?? throw new StoreDataException("A storeId claim is required to create a prescription review queue item.");

            await CreatePrescriptionReviewQueueIfMissingAsync(storeId, order.Id, prescription.Id, cancellationToken);
        }

        return new OrderSubmitResponse(
            order.Id,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            prescription?.Id,
            order.PrescriptionReviewStatus == PrescriptionReviewStatus.PendingDoctorApproval);
    }

    public async Task<OrderDetailDto?> CompleteOrderAsync(
        Guid id,
        OrderCompleteRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var order = await LoadOrderDetailQuery(dbContext).FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (order is null)
        {
            return null;
        }

        if (order.Status != OrderStatus.Pending)
        {
            throw new StoreDataException("Only Pending orders can be completed.");
        }

        if (request.PaidAmount < order.TotalAmount)
        {
            throw new StoreDataException("Paid amount must be greater than or equal to total amount.");
        }

        if (order.PrescriptionReviewStatus == PrescriptionReviewStatus.PendingDoctorApproval)
        {
            throw new StoreDataException("Prescription approval is required before completing this order.");
        }

        if (order.PrescriptionReviewStatus == PrescriptionReviewStatus.Rejected)
        {
            throw new StoreDataException("Prescription was rejected. This order cannot be completed with prescription-required products.");
        }

        await DecreaseInventoryAsync(dbContext, order.Items, cancellationToken);

        order.Status = OrderStatus.Completed;
        order.PaidAmount = request.PaidAmount;
        order.CompletedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var completedOrder = await LoadOrderDetailQuery(dbContext).AsNoTracking().SingleAsync(item => item.Id == id, cancellationToken);
        return MapOrderDetail(completedOrder);
    }

    public async Task<OrderDetailDto?> CancelOrderAsync(Guid id, OrderCancelRequest request, CancellationToken cancellationToken = default)
    {
        await using var dbContext = await storeDbContextFactory.CreateCurrentStoreDbContextAsync(cancellationToken);

        var order = await LoadOrderDetailQuery(dbContext).FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (order is null)
        {
            return null;
        }

        if (order.Status == OrderStatus.Completed)
        {
            throw new StoreDataException("Completed orders cannot be cancelled.");
        }

        order.Status = OrderStatus.Cancelled;
        order.CancelledAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(request.Reason))
        {
            order.Note = string.IsNullOrWhiteSpace(order.Note)
                ? request.Reason.Trim()
                : $"{order.Note} | Cancel reason: {request.Reason.Trim()}";
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return MapOrderDetail(order);
    }

    private static IQueryable<Order> LoadOrderDetailQuery(StoreDbContext dbContext)
    {
        return dbContext.Orders
            .Include(item => item.Customer)
            .Include(item => item.Items)
            .Include(item => item.Prescription)
            .ThenInclude(item => item!.Items);
    }

    private async Task<OrderItem[]> BuildOrderItemsAsync(
        StoreDbContext dbContext,
        Guid orderId,
        IReadOnlyCollection<OrderLineRequest> items,
        CancellationToken cancellationToken)
    {
        var productIds = items.Select(item => item.ProductId).Distinct().ToArray();
        var products = await dbContext.Products
            .Where(item => productIds.Contains(item.Id) && item.IsActive)
            .ToDictionaryAsync(item => item.Id, cancellationToken);
        var orderItems = new List<OrderItem>();

        foreach (var item in items)
        {
            if (!products.TryGetValue(item.ProductId, out var product))
            {
                throw new StoreDataException($"Product '{item.ProductId}' does not exist in the current store database.");
            }

            var orderItem = new OrderItem
            {
                OrderId = orderId,
                ProductId = product.Id,
                ProductName = product.Name,
                Quantity = item.Quantity,
                UnitPrice = product.Price,
                TotalPrice = product.Price * item.Quantity,
                IsPrescriptionRequired = product.IsPrescriptionRequired
            };

            orderItems.Add(orderItem);
        }

        return orderItems.ToArray();
    }

    private async Task ReplaceTrackedOrderItemsAsync(
        StoreDbContext dbContext,
        Order order,
        IReadOnlyCollection<OrderLineRequest> items,
        CancellationToken cancellationToken)
    {
        dbContext.OrderItems.RemoveRange(order.Items);
        order.Items.Clear();

        var newItems = await BuildOrderItemsAsync(dbContext, order.Id, items, cancellationToken);
        foreach (var item in newItems)
        {
            order.Items.Add(item);
        }

        dbContext.OrderItems.AddRange(newItems);
        order.TotalAmount = order.Items.Sum(item => item.TotalPrice);
    }

    private static async Task<CustomerSnapshot> ResolveCustomerSnapshotAsync(
        StoreDbContext dbContext,
        Guid? customerId,
        string? customerName,
        string? customerPhone,
        string? customerAddress,
        string? customerNote,
        CancellationToken cancellationToken)
    {
        if (customerId.HasValue)
        {
            var customer = await dbContext.Customers.FirstOrDefaultAsync(item => item.Id == customerId.Value, cancellationToken);
            if (customer is null)
            {
                throw new StoreDataException("CustomerId does not exist in the current store database.");
            }

            return new CustomerSnapshot(customer, customer.Id, customer.FullName, customer.PhoneNumber, customer.Address);
        }

        if (string.IsNullOrWhiteSpace(customerName) && string.IsNullOrWhiteSpace(customerPhone))
        {
            return new CustomerSnapshot(null, null, WalkInCustomerName, null, null);
        }

        var trimmedPhone = TrimOptional(customerPhone);
        if (trimmedPhone is not null)
        {
            var existingCustomer = await dbContext.Customers
                .FirstOrDefaultAsync(item => item.PhoneNumber == trimmedPhone, cancellationToken);

            if (existingCustomer is not null)
            {
                return new CustomerSnapshot(
                    existingCustomer,
                    existingCustomer.Id,
                    existingCustomer.FullName,
                    existingCustomer.PhoneNumber,
                    existingCustomer.Address);
            }
        }

        var newCustomer = new Customer
        {
            Id = Guid.NewGuid(),
            FullName = string.IsNullOrWhiteSpace(customerName) ? NewCustomerName : customerName.Trim(),
            PhoneNumber = trimmedPhone,
            Address = TrimOptional(customerAddress),
            Note = TrimOptional(customerNote),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        dbContext.Customers.Add(newCustomer);
        return new CustomerSnapshot(newCustomer, newCustomer.Id, newCustomer.FullName, newCustomer.PhoneNumber, newCustomer.Address);
    }

    private async Task DecreaseInventoryAsync(
        StoreDbContext dbContext,
        IEnumerable<OrderItem> orderItems,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var groupedItems = orderItems
            .GroupBy(item => item.ProductId)
            .Select(group => new
            {
                ProductId = group.Key,
                ProductName = group.First().ProductName,
                Quantity = group.Sum(item => item.Quantity)
            })
            .ToArray();

        foreach (var item in groupedItems)
        {
            var batches = await dbContext.InventoryBatches
                .Where(batch => batch.IsActive
                    && batch.ProductId == item.ProductId
                    && batch.Quantity > 0
                    && batch.ExpiryDate > now)
                .OrderBy(batch => batch.ExpiryDate)
                .ThenBy(batch => batch.CreatedAt)
                .ToListAsync(cancellationToken);

            var availableQuantity = batches.Sum(batch => batch.Quantity);
            if (availableQuantity < item.Quantity)
            {
                throw new StoreDataException($"Product '{item.ProductName}' does not have enough stock. Required {item.Quantity}, available {availableQuantity}.");
            }

            var remaining = item.Quantity;
            foreach (var batch in batches)
            {
                if (remaining == 0)
                {
                    break;
                }

                var deducted = Math.Min(batch.Quantity, remaining);
                batch.Quantity -= deducted;
                remaining -= deducted;
            }
        }
    }

    private async Task CreatePrescriptionReviewQueueIfMissingAsync(
        Guid storeId,
        Guid orderId,
        Guid prescriptionId,
        CancellationToken cancellationToken)
    {
        var exists = await masterDbContext.PrescriptionReviewQueue.AnyAsync(
            item => item.StoreId == storeId && item.StoreOrderId == orderId && item.StorePrescriptionId == prescriptionId,
            cancellationToken);

        if (exists)
        {
            return;
        }

        masterDbContext.PrescriptionReviewQueue.Add(new PrescriptionReviewQueue
        {
            Id = Guid.NewGuid(),
            StoreId = storeId,
            StoreOrderId = orderId,
            StorePrescriptionId = prescriptionId,
            Status = PrescriptionReviewStatus.PendingDoctorApproval,
            CreatedAt = DateTimeOffset.UtcNow
        });

        try
        {
            await masterDbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
        {
            throw new StoreDataException($"Prescription review queue could not be created: {exception.GetBaseException().Message}");
        }
    }

    private static void ValidateOrderCanBeUpdated(Order order)
    {
        if (order.Status is OrderStatus.Completed or OrderStatus.Cancelled)
        {
            throw new StoreDataException("Completed or cancelled orders cannot be updated.");
        }

        if (order.PaidAmount > 0)
        {
            throw new StoreDataException("Paid orders cannot be updated.");
        }

        if (order.PrescriptionReviewStatus is PrescriptionReviewStatus.Approved or PrescriptionReviewStatus.Rejected)
        {
            throw new StoreDataException("Reviewed prescription orders cannot be updated. Create a new order if changes are needed.");
        }

        if (order.Status == OrderStatus.Pending
            && order.PrescriptionReviewStatus is not PrescriptionReviewStatus.NotRequired
            && order.PrescriptionReviewStatus is not PrescriptionReviewStatus.PendingDoctorApproval)
        {
            throw new StoreDataException("This pending order cannot be updated in its current prescription review state.");
        }
    }

    private static async Task<Prescription> SyncPendingPrescriptionAsync(
        StoreDbContext dbContext,
        Order order,
        CancellationToken cancellationToken)
    {
        var prescription = order.Prescription;
        if (prescription is null)
        {
            prescription = new Prescription
            {
                Id = Guid.NewGuid(),
                OrderId = order.Id,
                CustomerId = order.CustomerId,
                ReviewStatus = PrescriptionReviewStatus.PendingDoctorApproval,
                CreatedAt = DateTime.UtcNow
            };

            dbContext.Prescriptions.Add(prescription);
            order.Prescription = prescription;
        }
        else
        {
            prescription.CustomerId = order.CustomerId;
            prescription.ReviewStatus = PrescriptionReviewStatus.PendingDoctorApproval;
            prescription.DoctorId = null;
            prescription.DoctorNote = null;
            prescription.ReviewedAt = null;
            ClearPrescriptionItems(dbContext, prescription);
        }

        var prescriptionItems = order.Items
            .Where(item => item.IsPrescriptionRequired)
            .Select(item => new PrescriptionItem
            {
                PrescriptionId = prescription.Id,
                ProductId = item.ProductId,
                ProductName = item.ProductName,
                Quantity = item.Quantity
            })
            .ToArray();

        foreach (var item in prescriptionItems)
        {
            prescription.Items.Add(item);
        }

        await dbContext.PrescriptionItems.AddRangeAsync(prescriptionItems, cancellationToken);
        return prescription;
    }

    private static void ClearPrescriptionItems(
        StoreDbContext dbContext,
        Prescription prescription)
    {
        dbContext.PrescriptionItems.RemoveRange(prescription.Items);
        prescription.Items.Clear();
    }

    private static void MarkPrescriptionNotRequired(Prescription? prescription)
    {
        if (prescription is null)
        {
            return;
        }

        prescription.ReviewStatus = PrescriptionReviewStatus.NotRequired;
        prescription.DoctorId = null;
        prescription.DoctorNote = null;
        prescription.ReviewedAt = null;
    }

    private async Task EnsurePrescriptionReviewQueuePendingAsync(
        Guid storeId,
        Guid orderId,
        Guid prescriptionId,
        CancellationToken cancellationToken)
    {
        var queueItem = await masterDbContext.PrescriptionReviewQueue.FirstOrDefaultAsync(
            item => item.StoreId == storeId && item.StoreOrderId == orderId && item.StorePrescriptionId == prescriptionId,
            cancellationToken);

        if (queueItem is null)
        {
            masterDbContext.PrescriptionReviewQueue.Add(new PrescriptionReviewQueue
            {
                Id = Guid.NewGuid(),
                StoreId = storeId,
                StoreOrderId = orderId,
                StorePrescriptionId = prescriptionId,
                Status = PrescriptionReviewStatus.PendingDoctorApproval,
                CreatedAt = DateTimeOffset.UtcNow
            });
        }
        else
        {
            queueItem.Status = PrescriptionReviewStatus.PendingDoctorApproval;
            queueItem.DoctorUserId = null;
            queueItem.ReviewNote = null;
            queueItem.ReviewedAt = null;
        }

        try
        {
            await masterDbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
        {
            throw new StoreDataException($"Prescription review queue could not be updated: {exception.GetBaseException().Message}");
        }
    }

    private async Task MarkPrescriptionReviewQueueNotRequiredAsync(
        Guid storeId,
        Guid orderId,
        CancellationToken cancellationToken)
    {
        var queueItems = await masterDbContext.PrescriptionReviewQueue
            .Where(item => item.StoreId == storeId
                && item.StoreOrderId == orderId
                && item.Status == PrescriptionReviewStatus.PendingDoctorApproval)
            .ToArrayAsync(cancellationToken);

        foreach (var queueItem in queueItems)
        {
            queueItem.Status = PrescriptionReviewStatus.NotRequired;
            queueItem.ReviewedAt = DateTimeOffset.UtcNow;
            queueItem.ReviewNote = "Prescription-required items were removed from the order.";
        }

        if (queueItems.Length > 0)
        {
            await masterDbContext.SaveChangesAsync(cancellationToken);
        }
    }

    private static void ValidateItems(IReadOnlyCollection<OrderLineRequest>? items)
    {
        if (items is null || items.Count == 0)
        {
            throw new StoreDataException("Order must contain at least one item.");
        }

        foreach (var item in items)
        {
            if (item.Quantity <= 0)
            {
                throw new StoreDataException("Order item quantity must be greater than 0.");
            }
        }
    }

    private Guid GetCurrentUserId()
    {
        return currentUserService.UserId ?? throw new StoreDataException("Authenticated user id is required.");
    }

    private static async Task<string> GenerateOrderCodeAsync(StoreDbContext dbContext, CancellationToken cancellationToken)
    {
        string orderCode;
        do
        {
            orderCode = $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}";
        }
        while (await dbContext.Orders.AnyAsync(item => item.OrderCode == orderCode, cancellationToken));

        return orderCode;
    }

    private static OrderStatus ParseOrderStatus(string value)
    {
        return Enum.TryParse<OrderStatus>(value, true, out var status)
            ? status
            : throw new StoreDataException($"Invalid order status '{value}'.");
    }

    private static PrescriptionReviewStatus ParsePrescriptionReviewStatus(string value)
    {
        return Enum.TryParse<PrescriptionReviewStatus>(value, true, out var status)
            ? status
            : throw new StoreDataException($"Invalid prescription review status '{value}'.");
    }

    private static OrderDto MapOrder(Order order)
    {
        return new OrderDto(
            order.Id,
            order.CustomerId,
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerAddress,
            order.OrderCode,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            order.TotalAmount,
            order.PaidAmount,
            order.Note,
            order.PatientClinicalNote,
            order.CreatedByUserId,
            order.CreatedAt,
            order.CompletedAt,
            order.CancelledAt);
    }

    private static OrderDetailDto MapOrderDetail(Order order)
    {
        return new OrderDetailDto(
            order.Id,
            order.CustomerId,
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerAddress,
            order.Customer is null
                ? null
                : new OrderCustomerDto(order.Customer.Id, order.Customer.FullName, order.Customer.PhoneNumber, order.Customer.Address),
            order.OrderCode,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            order.TotalAmount,
            order.PaidAmount,
            order.Note,
            order.PatientClinicalNote,
            order.CreatedByUserId,
            order.CreatedAt,
            order.CompletedAt,
            order.CancelledAt,
            order.Items.Select(MapOrderItem).ToArray(),
            order.Prescription is null ? null : MapPrescription(order.Prescription));
    }

    private static OrderItemDto MapOrderItem(OrderItem item)
    {
        return new OrderItemDto(item.Id, item.ProductId, item.ProductName, item.Quantity, item.UnitPrice, item.TotalPrice, item.IsPrescriptionRequired);
    }

    private static PrescriptionDto MapPrescription(Prescription prescription)
    {
        return new PrescriptionDto(
            prescription.Id,
            prescription.OrderId,
            prescription.CustomerId,
            prescription.DoctorId,
            prescription.PrescriptionImageUrl,
            prescription.ReviewStatus.ToString(),
            prescription.DoctorNote,
            prescription.ReviewedAt,
            prescription.CreatedAt,
            prescription.Items.Select(item => new PrescriptionItemDto(item.Id, item.ProductId, item.ProductName, item.Quantity, item.Note)).ToArray());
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

    private static string? TrimOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private sealed record CustomerSnapshot(
        Customer? Customer,
        Guid? CustomerId,
        string CustomerName,
        string? CustomerPhone,
        string? CustomerAddress);
}
