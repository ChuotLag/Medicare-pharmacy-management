using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Application.Doctor.Prescriptions;
using MediCarePharmacy.Application.Store;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using MediCarePharmacy.Domain.StoreEntities;
using MediCarePharmacy.Infrastructure.Data;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Doctor.Prescriptions;

public sealed class DoctorPrescriptionService(
    MasterDbContext masterDbContext,
    IStoreDbContextFactory storeDbContextFactory,
    ICurrentUserService currentUserService) : IDoctorPrescriptionService
{
    public async Task<PagedResultDto<DoctorPrescriptionListDto>> GetPendingAsync(
        DoctorPrescriptionQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);

        var queueItems = await masterDbContext.PrescriptionReviewQueue
            .AsNoTracking()
            .Include(item => item.Store)
            .Where(item => item.Status == PrescriptionReviewStatus.PendingDoctorApproval)
            .OrderByDescending(item => item.CreatedAt)
            .ToArrayAsync(cancellationToken);

        var results = new List<DoctorPrescriptionListDto>();
        foreach (var queueItem in queueItems)
        {
            var prescription = await LoadPrescriptionAsync(queueItem.StoreId, queueItem.StorePrescriptionId, asNoTracking: true, cancellationToken);
            if (prescription is null || prescription.ReviewStatus != PrescriptionReviewStatus.PendingDoctorApproval)
            {
                continue;
            }

            var dto = MapList(queueItem, prescription);
            if (MatchesKeyword(dto, request.Keyword))
            {
                results.Add(dto);
            }
        }

        var totalCount = results.Count;
        var pagedItems = results
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToArray();

        return new PagedResultDto<DoctorPrescriptionListDto>(pagedItems, page, pageSize, totalCount);
    }

    public async Task<DoctorPrescriptionDetailDto?> GetDetailAsync(Guid prescriptionId, CancellationToken cancellationToken = default)
    {
        var queueItem = await FindQueueByPrescriptionAsync(prescriptionId, asNoTracking: true, cancellationToken);
        if (queueItem is null)
        {
            return null;
        }

        var prescription = await LoadPrescriptionAsync(queueItem.StoreId, queueItem.StorePrescriptionId, asNoTracking: true, cancellationToken);
        return prescription is null ? null : MapDetail(queueItem, prescription);
    }

    public Task<DoctorPrescriptionDetailDto?> ApproveAsync(
        Guid prescriptionId,
        DoctorPrescriptionApproveRequest request,
        CancellationToken cancellationToken = default)
    {
        return ReviewAsync(prescriptionId, PrescriptionReviewStatus.Approved, request.DoctorNote, cancellationToken);
    }

    public Task<DoctorPrescriptionDetailDto?> RejectAsync(
        Guid prescriptionId,
        DoctorPrescriptionRejectRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.DoctorNote))
        {
            throw new StoreDataException("Doctor note is required when rejecting a prescription.");
        }

        return ReviewAsync(prescriptionId, PrescriptionReviewStatus.Rejected, request.DoctorNote, cancellationToken);
    }

    private async Task<DoctorPrescriptionDetailDto?> ReviewAsync(
        Guid prescriptionId,
        PrescriptionReviewStatus reviewStatus,
        string? doctorNote,
        CancellationToken cancellationToken)
    {
        var doctorUserId = currentUserService.UserId ?? throw new StoreDataException("Authenticated doctor user id is required.");
        var queueItem = await FindQueueByPrescriptionAsync(prescriptionId, asNoTracking: false, cancellationToken);
        if (queueItem is null)
        {
            return null;
        }

        if (queueItem.Status != PrescriptionReviewStatus.PendingDoctorApproval)
        {
            throw new StoreDataException("Only pending prescriptions can be reviewed.");
        }

        await using var storeDbContext = await storeDbContextFactory.CreateStoreDbContextAsync(queueItem.StoreId, cancellationToken);
        await using var transaction = await storeDbContext.Database.BeginTransactionAsync(cancellationToken);

        var prescription = await LoadPrescriptionQuery(storeDbContext, asNoTracking: false)
            .FirstOrDefaultAsync(item => item.Id == queueItem.StorePrescriptionId, cancellationToken);

        if (prescription is null)
        {
            return null;
        }

        if (prescription.ReviewStatus != PrescriptionReviewStatus.PendingDoctorApproval)
        {
            throw new StoreDataException("Only pending prescriptions can be reviewed.");
        }

        var now = DateTime.UtcNow;
        prescription.ReviewStatus = reviewStatus;
        prescription.DoctorId = doctorUserId;
        prescription.DoctorNote = TrimOptional(doctorNote);
        prescription.ReviewedAt = now;

        if (prescription.Order is null)
        {
            throw new StoreDataException("Prescription order was not found in the store database.");
        }

        prescription.Order.PrescriptionReviewStatus = reviewStatus;

        await storeDbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        queueItem.Status = reviewStatus;
        queueItem.DoctorUserId = doctorUserId;
        queueItem.ReviewNote = TrimOptional(doctorNote);
        queueItem.ReviewedAt = DateTimeOffset.UtcNow;
        await masterDbContext.SaveChangesAsync(cancellationToken);

        return MapDetail(queueItem, prescription);
    }

    private async Task<PrescriptionReviewQueue?> FindQueueByPrescriptionAsync(
        Guid prescriptionId,
        bool asNoTracking,
        CancellationToken cancellationToken)
    {
        var query = masterDbContext.PrescriptionReviewQueue
            .Include(item => item.Store)
            .Where(item => item.StorePrescriptionId == prescriptionId);

        if (asNoTracking)
        {
            query = query.AsNoTracking();
        }

        return await query.FirstOrDefaultAsync(cancellationToken);
    }

    private async Task<Prescription?> LoadPrescriptionAsync(
        Guid storeId,
        Guid prescriptionId,
        bool asNoTracking,
        CancellationToken cancellationToken)
    {
        await using var storeDbContext = await storeDbContextFactory.CreateStoreDbContextAsync(storeId, cancellationToken);
        return await LoadPrescriptionQuery(storeDbContext, asNoTracking)
            .FirstOrDefaultAsync(item => item.Id == prescriptionId, cancellationToken);
    }

    private static IQueryable<Prescription> LoadPrescriptionQuery(StoreDbContext storeDbContext, bool asNoTracking)
    {
        var query = storeDbContext.Prescriptions
            .Include(item => item.Order)
            .Include(item => item.Items)
            .AsQueryable();

        return asNoTracking ? query.AsNoTracking() : query;
    }

    private static DoctorPrescriptionListDto MapList(PrescriptionReviewQueue queueItem, Prescription prescription)
    {
        return new DoctorPrescriptionListDto(
            prescription.Id,
            prescription.OrderId,
            queueItem.StoreId,
            queueItem.Store?.Name,
            prescription.Order?.CustomerName,
            prescription.Order?.CustomerPhone,
            prescription.PrescriptionImageUrl,
            prescription.ReviewStatus.ToString(),
            prescription.CreatedAt);
    }

    private static DoctorPrescriptionDetailDto MapDetail(PrescriptionReviewQueue queueItem, Prescription prescription)
    {
        var order = prescription.Order ?? throw new StoreDataException("Prescription order was not found in the store database.");

        return new DoctorPrescriptionDetailDto(
            prescription.Id,
            order.Id,
            order.OrderCode,
            order.Status.ToString(),
            order.PrescriptionReviewStatus.ToString(),
            queueItem.StoreId,
            queueItem.Store?.Name,
            order.CustomerId,
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerAddress,
            order.PatientClinicalNote,
            order.TotalAmount,
            prescription.PrescriptionImageUrl,
            prescription.DoctorNote,
            prescription.ReviewStatus.ToString(),
            prescription.CreatedAt,
            prescription.ReviewedAt,
            prescription.Items.Select(item => new DoctorPrescriptionItemDto(
                item.Id,
                item.ProductId,
                item.ProductName,
                item.Quantity,
                item.Note)).ToArray());
    }

    private static bool MatchesKeyword(DoctorPrescriptionListDto item, string? keyword)
    {
        if (string.IsNullOrWhiteSpace(keyword))
        {
            return true;
        }

        var value = keyword.Trim();
        return item.PrescriptionId.ToString().Contains(value, StringComparison.OrdinalIgnoreCase)
            || item.OrderId.ToString().Contains(value, StringComparison.OrdinalIgnoreCase)
            || (item.StoreName?.Contains(value, StringComparison.OrdinalIgnoreCase) ?? false)
            || (item.CustomerName?.Contains(value, StringComparison.OrdinalIgnoreCase) ?? false)
            || (item.CustomerPhone?.Contains(value, StringComparison.OrdinalIgnoreCase) ?? false);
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
}
