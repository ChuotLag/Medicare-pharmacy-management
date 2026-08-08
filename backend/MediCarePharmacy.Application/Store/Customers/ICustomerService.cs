using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.Customers;

public interface ICustomerService
{
    Task<PagedResultDto<CustomerDto>> GetCustomersAsync(CustomerQueryRequest request, CancellationToken cancellationToken = default);
    Task<CustomerDetailDto?> GetCustomerAsync(Guid id, CancellationToken cancellationToken = default);
    Task<CustomerDto> CreateCustomerAsync(CustomerCreateRequest request, CancellationToken cancellationToken = default);
    Task<CustomerDto?> UpdateCustomerAsync(Guid id, CustomerUpdateRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteCustomerAsync(Guid id, CancellationToken cancellationToken = default);
    Task<PagedResultDto<CustomerOrderHistoryDto>?> GetCustomerOrdersAsync(Guid id, CustomerOrderHistoryQueryRequest request, CancellationToken cancellationToken = default);
}
