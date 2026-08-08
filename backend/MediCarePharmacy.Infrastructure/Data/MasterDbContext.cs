using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.MasterEntities;
using Microsoft.EntityFrameworkCore;
using MasterStore = MediCarePharmacy.Domain.MasterEntities.Store;

namespace MediCarePharmacy.Infrastructure.Data;

public class MasterDbContext(DbContextOptions<MasterDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<MasterStore> Stores => Set<MasterStore>();
    public DbSet<UserStore> UserStores => Set<UserStore>();
    public DbSet<DoctorProfile> DoctorProfiles => Set<DoctorProfile>();
    public DbSet<TenantConnectionString> TenantConnectionStrings => Set<TenantConnectionString>();
    public DbSet<PrescriptionReviewQueue> PrescriptionReviewQueue => Set<PrescriptionReviewQueue>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasIndex(role => role.Name).IsUnique();
            entity.Property(role => role.Name).HasConversion<string>().HasMaxLength(50);
            entity.Property(role => role.DisplayName).HasMaxLength(100);

            entity.HasData(
                new Role { Id = Guid.Parse("4a9f8a10-9f13-42af-a781-b6511af3244d"), Name = SystemRoleName.SystemAdmin, DisplayName = "System Admin" },
                new Role { Id = Guid.Parse("257b4682-d0ce-4939-9b05-e13fd46af9e2"), Name = SystemRoleName.StoreOwner, DisplayName = "Store Owner" },
                new Role { Id = Guid.Parse("4fa5b94e-9b7e-4e4f-a4c3-1d3b5133c94c"), Name = SystemRoleName.StoreStaff, DisplayName = "Store Staff" },
                new Role { Id = Guid.Parse("62e0972a-9d73-4076-9b16-47f0d0b91576"), Name = SystemRoleName.Doctor, DisplayName = "Doctor" });
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(user => user.Email).IsUnique();
            entity.Property(user => user.FullName).HasMaxLength(150);
            entity.Property(user => user.Email).HasMaxLength(256);
            entity.Property(user => user.PasswordHash).HasMaxLength(500);
            entity.HasOne(user => user.Role).WithMany(role => role.Users).HasForeignKey(user => user.RoleId);
        });

        modelBuilder.Entity<MasterStore>(entity =>
        {
            entity.HasIndex(store => store.Code).IsUnique();
            entity.Property(store => store.Name).HasMaxLength(200);
            entity.Property(store => store.Code).HasMaxLength(50);
            entity.Property(store => store.Address).HasMaxLength(500);
            entity.Property(store => store.PhoneNumber).HasMaxLength(30);
        });

        modelBuilder.Entity<UserStore>(entity =>
        {
            entity.HasKey(userStore => new { userStore.UserId, userStore.StoreId });
            entity.HasOne(userStore => userStore.User).WithMany(user => user.UserStores).HasForeignKey(userStore => userStore.UserId);
            entity.HasOne(userStore => userStore.Store).WithMany(store => store.UserStores).HasForeignKey(userStore => userStore.StoreId);
        });

        modelBuilder.Entity<DoctorProfile>(entity =>
        {
            entity.HasIndex(profile => profile.UserId).IsUnique();
            entity.Property(profile => profile.PhoneNumber).HasMaxLength(30);
            entity.Property(profile => profile.LicenseNumber).HasMaxLength(100);
            entity.Property(profile => profile.Specialization).HasMaxLength(150);
            entity.HasOne(profile => profile.User).WithOne(user => user.DoctorProfile).HasForeignKey<DoctorProfile>(profile => profile.UserId);
        });

        modelBuilder.Entity<TenantConnectionString>(entity =>
        {
            entity.HasIndex(connection => connection.StoreId).IsUnique();
            entity.Property(connection => connection.ConnectionString).HasMaxLength(1000);
            entity.HasOne(connection => connection.Store).WithOne(store => store.TenantConnectionString).HasForeignKey<TenantConnectionString>(connection => connection.StoreId);
        });

        modelBuilder.Entity<PrescriptionReviewQueue>(entity =>
        {
            entity.Property(queue => queue.Status).HasConversion<string>().HasMaxLength(50);
            entity.Property(queue => queue.ReviewNote).HasMaxLength(1000);
            entity.HasOne(queue => queue.Store).WithMany().HasForeignKey(queue => queue.StoreId);
            entity.HasOne(queue => queue.DoctorUser).WithMany().HasForeignKey(queue => queue.DoctorUserId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
