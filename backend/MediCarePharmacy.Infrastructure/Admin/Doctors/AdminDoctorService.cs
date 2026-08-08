using MediCarePharmacy.Application.Admin.Doctors;
using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using MediCarePharmacy.Infrastructure.Auth;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Admin.Doctors;

public sealed class AdminDoctorService(
    MasterDbContext masterDbContext,
    IPasswordHasher passwordHasher) : IAdminDoctorService
{
    public async Task<AdminDoctorDto> CreateDoctorAsync(
        AdminDoctorCreateRequest request,
        CancellationToken cancellationToken = default)
    {
        var fullName = Required(request.FullName, "Full name");
        var email = Required(request.Email, "Email").ToLowerInvariant();
        var password = Required(request.Password, "Password");

        if (await masterDbContext.Users.AnyAsync(item => item.Email.ToLower() == email, cancellationToken))
        {
            throw new AdminDoctorException($"Email '{email}' already exists.");
        }

        var doctorRole = await masterDbContext.Roles.SingleAsync(item => item.Name == SystemRoleName.Doctor, cancellationToken);
        await using var transaction = await masterDbContext.Database.BeginTransactionAsync(cancellationToken);

        var user = new User
        {
            Id = Guid.NewGuid(),
            RoleId = doctorRole.Id,
            FullName = fullName,
            Email = email,
            PasswordHash = passwordHasher.Hash(password),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var profile = new DoctorProfile
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            PhoneNumber = TrimOptional(request.PhoneNumber),
            LicenseNumber = TrimOptional(request.LicenseNumber) ?? string.Empty,
            Specialization = TrimOptional(request.Specialization),
            IsAvailableForReview = true
        };

        masterDbContext.Users.Add(user);
        masterDbContext.DoctorProfiles.Add(profile);

        await masterDbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        user.Role = doctorRole;
        user.DoctorProfile = profile;
        return MapDoctor(user, profile, doctorRole.Name.ToString());
    }

    public async Task<PagedResultDto<AdminDoctorDto>> GetDoctorsAsync(
        AdminDoctorQueryRequest request,
        CancellationToken cancellationToken = default)
    {
        var query = masterDbContext.Users
            .AsNoTracking()
            .Include(item => item.Role)
            .Include(item => item.DoctorProfile)
            .Where(item => item.Role != null && item.Role.Name == SystemRoleName.Doctor && item.DoctorProfile != null);

        if (!string.IsNullOrWhiteSpace(request.Keyword))
        {
            var keyword = request.Keyword.Trim();
            query = query.Where(item => item.FullName.Contains(keyword)
                || item.Email.Contains(keyword)
                || (item.DoctorProfile != null && item.DoctorProfile.PhoneNumber != null && item.DoctorProfile.PhoneNumber.Contains(keyword))
                || (item.DoctorProfile != null && item.DoctorProfile.LicenseNumber.Contains(keyword))
                || (item.DoctorProfile != null && item.DoctorProfile.Specialization != null && item.DoctorProfile.Specialization.Contains(keyword)));
        }

        var page = NormalizePage(request.Page);
        var pageSize = NormalizePageSize(request.PageSize);
        var totalCount = await query.CountAsync(cancellationToken);

        var doctors = await query
            .OrderBy(item => item.FullName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToArrayAsync(cancellationToken);

        var items = doctors
            .Select(item => MapDoctor(item, item.DoctorProfile!, item.Role!.Name.ToString()))
            .ToArray();

        return new PagedResultDto<AdminDoctorDto>(items, page, pageSize, totalCount);
    }

    public async Task<AdminDoctorDto?> GetDoctorAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var doctor = await masterDbContext.Users
            .AsNoTracking()
            .Include(item => item.Role)
            .Include(item => item.DoctorProfile)
            .FirstOrDefaultAsync(item => item.Id == userId
                && item.Role != null
                && item.Role.Name == SystemRoleName.Doctor
                && item.DoctorProfile != null,
                cancellationToken);

        return doctor is null ? null : MapDoctor(doctor, doctor.DoctorProfile!, doctor.Role!.Name.ToString());
    }

    public async Task<AdminDoctorDto?> UpdateDoctorAsync(
        Guid userId,
        AdminDoctorUpdateRequest request,
        CancellationToken cancellationToken = default)
    {
        var doctor = await masterDbContext.Users
            .Include(item => item.Role)
            .Include(item => item.DoctorProfile)
            .FirstOrDefaultAsync(item => item.Id == userId
                && item.Role != null
                && item.Role.Name == SystemRoleName.Doctor
                && item.DoctorProfile != null,
                cancellationToken);

        if (doctor is null)
        {
            return null;
        }

        var fullName = Required(request.FullName, "Full name");
        doctor.FullName = fullName;
        doctor.IsActive = request.IsActive;
        doctor.DoctorProfile!.PhoneNumber = TrimOptional(request.PhoneNumber);
        doctor.DoctorProfile.LicenseNumber = TrimOptional(request.LicenseNumber) ?? string.Empty;
        doctor.DoctorProfile.Specialization = TrimOptional(request.Specialization);

        await masterDbContext.SaveChangesAsync(cancellationToken);
        return MapDoctor(doctor, doctor.DoctorProfile, doctor.Role!.Name.ToString());
    }

    private static AdminDoctorDto MapDoctor(User user, DoctorProfile profile, string role)
    {
        return new AdminDoctorDto(
            user.Id,
            profile.Id,
            user.FullName,
            user.Email,
            role,
            profile.PhoneNumber,
            string.IsNullOrWhiteSpace(profile.LicenseNumber) ? null : profile.LicenseNumber,
            profile.Specialization,
            user.IsActive);
    }

    private static string Required(string? value, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new AdminDoctorException($"{fieldName} is required.");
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
