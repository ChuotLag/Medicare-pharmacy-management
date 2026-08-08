using MediCarePharmacy.Application.Common;

namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public interface IElectronicInvoiceService
{
    Task<PagedResultDto<ElectronicInvoiceDto>> GetInvoicesAsync(ElectronicInvoiceQueryRequest request, CancellationToken cancellationToken = default);
    Task<ElectronicInvoiceDetailDto?> GetInvoiceAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ElectronicInvoiceDetailDto?> GetInvoiceByOrderAsync(Guid orderId, CancellationToken cancellationToken = default);
    Task<ElectronicInvoiceDetailDto> CreateInvoiceAsync(ElectronicInvoiceCreateRequest request, CancellationToken cancellationToken = default);
    Task<ElectronicInvoiceDetailDto?> UpdateInvoiceAsync(Guid id, ElectronicInvoiceUpdateRequest request, CancellationToken cancellationToken = default);
    Task<ElectronicInvoiceDetailDto?> CancelInvoiceAsync(Guid id, ElectronicInvoiceCancelRequest request, CancellationToken cancellationToken = default);
}
