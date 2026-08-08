using MediCarePharmacy.Domain.Enums;
using MediCarePharmacy.Domain.StoreEntities;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Data;

public class StoreDbContext(DbContextOptions<StoreDbContext> options) : DbContext(options)
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<InventoryBatch> InventoryBatches => Set<InventoryBatch>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();
    public DbSet<ElectronicInvoice> ElectronicInvoices => Set<ElectronicInvoice>();
    public DbSet<StoreSetting> StoreSettings => Set<StoreSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasIndex(item => item.Name).IsUnique();
            entity.Property(item => item.Name).HasMaxLength(150);
            entity.Property(item => item.Description).HasMaxLength(500);
            entity.Property(item => item.ImageUrl).HasMaxLength(1000);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasIndex(item => item.Name);
            entity.HasIndex(item => item.Barcode).IsUnique().HasFilter("[Barcode] IS NOT NULL");
            entity.Property(item => item.Name).HasMaxLength(200);
            entity.Property(item => item.Description).HasMaxLength(1000);
            entity.Property(item => item.Price).HasPrecision(18, 2);
            entity.Property(item => item.ImageUrl).HasMaxLength(1000);
            entity.Property(item => item.Barcode).HasMaxLength(100);
            entity.HasOne(item => item.Category).WithMany(item => item.Products).HasForeignKey(item => item.CategoryId);
        });

        modelBuilder.Entity<InventoryBatch>(entity =>
        {
            entity.HasIndex(item => new { item.ProductId, item.BatchNumber }).IsUnique();
            entity.Property(item => item.BatchNumber).HasMaxLength(100);
            entity.Property(item => item.ImportPrice).HasPrecision(18, 2);
            entity.Property(item => item.SellingPrice).HasPrecision(18, 2);
            entity.Property(item => item.IsActive).HasDefaultValue(true);
            entity.HasOne(item => item.Product).WithMany(item => item.InventoryBatches).HasForeignKey(item => item.ProductId);
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.HasIndex(item => item.PhoneNumber);
            entity.Property(item => item.FullName).HasMaxLength(150);
            entity.Property(item => item.PhoneNumber).HasMaxLength(30);
            entity.Property(item => item.Address).HasMaxLength(500);
            entity.Property(item => item.Note).HasMaxLength(1000);
            entity.Property(item => item.IsActive).HasDefaultValue(true);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasIndex(item => item.OrderCode).IsUnique();
            entity.Property(item => item.CustomerName).HasMaxLength(150);
            entity.Property(item => item.CustomerPhone).HasMaxLength(30);
            entity.Property(item => item.CustomerAddress).HasMaxLength(500);
            entity.Property(item => item.OrderCode).HasMaxLength(50);
            entity.Property(item => item.Status).HasConversion<string>().HasMaxLength(30);
            entity.Property(item => item.PrescriptionReviewStatus).HasConversion<string>().HasMaxLength(50);
            entity.Property(item => item.TotalAmount).HasPrecision(18, 2);
            entity.Property(item => item.PaidAmount).HasPrecision(18, 2);
            entity.Property(item => item.Note).HasMaxLength(1000);
            entity.Property(item => item.PatientClinicalNote).HasMaxLength(2000);
            entity.HasOne(item => item.Customer).WithMany(item => item.Orders).HasForeignKey(item => item.CustomerId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.Property(item => item.ProductName).HasMaxLength(200);
            entity.Property(item => item.UnitPrice).HasPrecision(18, 2);
            entity.Property(item => item.TotalPrice).HasPrecision(18, 2);
            entity.HasOne(item => item.Order).WithMany(item => item.Items).HasForeignKey(item => item.OrderId);
            entity.HasOne(item => item.Product).WithMany(item => item.OrderItems).HasForeignKey(item => item.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Prescription>(entity =>
        {
            entity.HasIndex(item => item.OrderId).IsUnique();
            entity.Property(item => item.PrescriptionImageUrl).HasMaxLength(1000);
            entity.Property(item => item.ReviewStatus).HasConversion<string>().HasMaxLength(50);
            entity.Property(item => item.DoctorNote).HasMaxLength(1000);
            entity.HasOne(item => item.Order).WithOne(item => item.Prescription).HasForeignKey<Prescription>(item => item.OrderId);
            entity.HasOne(item => item.Customer).WithMany(item => item.Prescriptions).HasForeignKey(item => item.CustomerId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<PrescriptionItem>(entity =>
        {
            entity.Property(item => item.ProductName).HasMaxLength(200);
            entity.Property(item => item.Note).HasMaxLength(1000);
            entity.HasOne(item => item.Prescription).WithMany(item => item.Items).HasForeignKey(item => item.PrescriptionId);
            entity.HasOne(item => item.Product).WithMany(item => item.PrescriptionItems).HasForeignKey(item => item.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ElectronicInvoice>(entity =>
        {
            entity.HasIndex(item => item.OrderId).IsUnique();
            entity.HasIndex(item => item.InvoiceNumber).IsUnique();
            entity.Property(item => item.InvoiceNumber).HasMaxLength(100);
            entity.Property(item => item.InvoiceCode).HasMaxLength(100);
            entity.Property(item => item.ProviderName).HasMaxLength(150);
            entity.Property(item => item.InvoiceUrl).HasMaxLength(1000);
            entity.Property(item => item.Status).HasMaxLength(50);
            entity.Property(item => item.Note).HasMaxLength(1000);
            entity.HasOne(item => item.Order).WithOne(item => item.ElectronicInvoice).HasForeignKey<ElectronicInvoice>(item => item.OrderId);
        });

        modelBuilder.Entity<StoreSetting>(entity =>
        {
            entity.Property(item => item.StoreDisplayName).HasMaxLength(200);
            entity.Property(item => item.StoreAddress).HasMaxLength(500);
            entity.Property(item => item.StorePhoneNumber).HasMaxLength(30);
            entity.Property(item => item.StoreEmail).HasMaxLength(200);
            entity.Property(item => item.TaxCode).HasMaxLength(50);
            entity.Property(item => item.LicenseNumber).HasMaxLength(100);
            entity.Property(item => item.LogoUrl).HasMaxLength(1000);
            entity.Property(item => item.ReceiptFooter).HasMaxLength(1000);
            entity.Property(item => item.ReceiptNote).HasMaxLength(1000);
            entity.Property(item => item.NearExpiryWarningDays).HasDefaultValue(60);
        });
    }

    public override int SaveChanges()
    {
        ApplyUtcTimestamps();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        ApplyUtcTimestamps();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void ApplyUtcTimestamps()
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Added)
            {
                SetPropertyIfExists(entry.Entity, "CreatedAt", now);
                SetPropertyIfExists(entry.Entity, "UpdatedAt", now);
            }

            if (entry.State == EntityState.Modified)
            {
                SetPropertyIfExists(entry.Entity, "UpdatedAt", now);
            }
        }
    }

    private static void SetPropertyIfExists(object entity, string propertyName, DateTime value)
    {
        var property = entity.GetType().GetProperty(propertyName);
        if (property?.PropertyType == typeof(DateTime) && property.CanWrite)
        {
            property.SetValue(entity, value);
        }

        if (property?.PropertyType == typeof(DateTime?) && property.CanWrite)
        {
            property.SetValue(entity, value);
        }
    }
}
