using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using MediCarePharmacy.Infrastructure.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MediCarePharmacy.Infrastructure.Data;

public static class MasterDatabaseSeeder
{
    private static readonly IReadOnlyDictionary<SystemRoleName, string> DefaultRoles = new Dictionary<SystemRoleName, string>
    {
        [SystemRoleName.SystemAdmin] = "System Admin",
        [SystemRoleName.StoreOwner] = "Store Owner",
        [SystemRoleName.StoreStaff] = "Store Staff",
        [SystemRoleName.Doctor] = "Doctor"
    };

    public static async Task SeedMasterDatabaseAsync(this IServiceProvider services, string environmentName)
    {
        using var scope = services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<MasterDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();

        await SeedRolesAsync(dbContext);

        if (string.Equals(environmentName, "Development", StringComparison.OrdinalIgnoreCase))
        {
            await SeedDevelopmentSystemAdminAsync(dbContext, passwordHasher, configuration);
            await SeedDevelopmentDoctorAsync(dbContext, passwordHasher, configuration);
        }
    }

    private static async Task SeedRolesAsync(MasterDbContext dbContext)
    {
        foreach (var role in DefaultRoles)
        {
            var existingRole = await dbContext.Roles.FirstOrDefaultAsync(item => item.Name == role.Key);
            if (existingRole is null)
            {
                dbContext.Roles.Add(new Role
                {
                    Id = Guid.NewGuid(),
                    Name = role.Key,
                    DisplayName = role.Value
                });
            }
            else if (existingRole.DisplayName != role.Value)
            {
                existingRole.DisplayName = role.Value;
            }
        }

        await dbContext.SaveChangesAsync();
    }

    private static async Task SeedDevelopmentSystemAdminAsync(
        MasterDbContext dbContext,
        IPasswordHasher passwordHasher,
        IConfiguration configuration)
    {
        var seedSection = configuration.GetSection("Seed:SystemAdmin");
        var enabled = bool.TryParse(seedSection["Enabled"], out var isEnabled) && isEnabled;
        if (!enabled)
        {
            return;
        }

        var email = seedSection["Email"]?.Trim().ToLowerInvariant();
        var password = seedSection["Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var exists = await dbContext.Users.AnyAsync(item => item.Email.ToLower() == email);
        if (exists)
        {
            return;
        }

        var systemAdminRole = await dbContext.Roles.SingleAsync(item => item.Name == SystemRoleName.SystemAdmin);

        dbContext.Users.Add(new User
        {
            Id = Guid.NewGuid(),
            RoleId = systemAdminRole.Id,
            FullName = "Development System Admin",
            Email = email,
            PasswordHash = passwordHasher.Hash(password),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();
    }

    private static async Task SeedDevelopmentDoctorAsync(
        MasterDbContext dbContext,
        IPasswordHasher passwordHasher,
        IConfiguration configuration)
    {
        var seedSection = configuration.GetSection("Seed:Doctor");
        var enabled = bool.TryParse(seedSection["Enabled"], out var isEnabled) && isEnabled;
        if (!enabled)
        {
            return;
        }

        var email = seedSection["Email"]?.Trim().ToLowerInvariant();
        var password = seedSection["Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var doctorRole = await dbContext.Roles.SingleAsync(item => item.Name == SystemRoleName.Doctor);
        var user = await dbContext.Users.FirstOrDefaultAsync(item => item.Email.ToLower() == email);

        if (user is null)
        {
            user = new User
            {
                Id = Guid.NewGuid(),
                RoleId = doctorRole.Id,
                FullName = "Development Doctor",
                Email = email,
                PasswordHash = passwordHasher.Hash(password),
                IsActive = true,
                CreatedAt = DateTimeOffset.UtcNow
            };

            dbContext.Users.Add(user);
        }

        var hasProfile = await dbContext.DoctorProfiles.AnyAsync(item => item.UserId == user.Id);
        if (!hasProfile)
        {
            dbContext.DoctorProfiles.Add(new DoctorProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                LicenseNumber = "DEV-DOCTOR",
                Specialization = "General Pharmacy Review",
                IsAvailableForReview = true
            });
        }

        await dbContext.SaveChangesAsync();
    }
}
