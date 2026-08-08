using MediCarePharmacy.Application.Auth;
using MediCarePharmacy.Application.Admin.Doctors;
using MediCarePharmacy.Application.Admin.Stores;
using MediCarePharmacy.Application.Doctor.Prescriptions;
using MediCarePharmacy.Application.Tenancy;
using MediCarePharmacy.Application.Store.Categories;
using MediCarePharmacy.Application.Store.Customers;
using MediCarePharmacy.Application.Store.ElectronicInvoices;
using MediCarePharmacy.Application.Store.Inventory;
using MediCarePharmacy.Application.Store.Orders;
using MediCarePharmacy.Application.Store.Products;
using MediCarePharmacy.Application.Store.Reports;
using MediCarePharmacy.Application.Store.Settings;
using MediCarePharmacy.Infrastructure.Admin.Stores;
using MediCarePharmacy.Infrastructure.Admin.Doctors;
using MediCarePharmacy.Infrastructure.Auth;
using MediCarePharmacy.Infrastructure.Data;
using MediCarePharmacy.Infrastructure.Doctor.Prescriptions;
using MediCarePharmacy.Infrastructure.Store.Categories;
using MediCarePharmacy.Infrastructure.Store.Customers;
using MediCarePharmacy.Infrastructure.Store.ElectronicInvoices;
using MediCarePharmacy.Infrastructure.Store.Inventory;
using MediCarePharmacy.Infrastructure.Store.Orders;
using MediCarePharmacy.Infrastructure.Store.Products;
using MediCarePharmacy.Infrastructure.Store.Reports;
using MediCarePharmacy.Infrastructure.Store.Settings;
using MediCarePharmacy.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MediCarePharmacy.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtOptions>(options =>
        {
            var section = configuration.GetSection(JwtOptions.SectionName);
            options.Issuer = section["Issuer"] ?? string.Empty;
            options.Audience = section["Audience"] ?? string.Empty;
            options.SecretKey = section["SecretKey"] ?? string.Empty;

            if (int.TryParse(section["ExpiresInMinutes"], out var expiresInMinutes))
            {
                options.ExpiresInMinutes = expiresInMinutes;
            }
        });

        services.AddDbContext<MasterDbContext>(options =>
            options.UseSqlServer(configuration.GetConnectionString("MasterDatabase")));

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IAdminDoctorService, AdminDoctorService>();
        services.AddScoped<IAdminStoreService, AdminStoreService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IDoctorPrescriptionService, DoctorPrescriptionService>();
        services.AddScoped<IElectronicInvoiceService, ElectronicInvoiceService>();
        services.AddScoped<IInventoryService, InventoryService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IReportService, ReportService>();
        services.AddScoped<IStoreSettingService, StoreSettingService>();
        services.AddScoped<ITenantService, TenantService>();
        services.AddScoped<IStoreDbContextFactory, StoreDbContextFactory>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<IJwtTokenService, JwtTokenService>();

        return services;
    }
}
