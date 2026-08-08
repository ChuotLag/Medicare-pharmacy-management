using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.Orders;

public interface IOrderService
{
    Task<PagedResultDto<OrderDto>> GetOrdersAsync(OrderQueryRequest request, CancellationToken cancellationToken = default);
    Task<OrderDetailDto?> GetOrderAsync(Guid id, CancellationToken cancellationToken = default);
    Task<OrderDetailDto> CreateOrderAsync(OrderCreateRequest request, CancellationToken cancellationToken = default);
    Task<OrderDetailDto?> UpdateOrderAsync(Guid id, OrderUpdateRequest request, CancellationToken cancellationToken = default);
    Task<OrderSubmitResponse?> SubmitOrderAsync(Guid id, CancellationToken cancellationToken = default);
    Task<OrderDetailDto?> CompleteOrderAsync(Guid id, OrderCompleteRequest request, CancellationToken cancellationToken = default);
    Task<OrderDetailDto?> CancelOrderAsync(Guid id, OrderCancelRequest request, CancellationToken cancellationToken = default);
}
