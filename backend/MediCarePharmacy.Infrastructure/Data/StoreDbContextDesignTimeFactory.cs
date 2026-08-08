using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace MediCarePharmacy.Infrastructure.Data;

public sealed class StoreDbContextDesignTimeFactory : IDesignTimeDbContextFactory<StoreDbContext>
{
    public StoreDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<StoreDbContext>()
            .UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=MediCarePharmacy_Store_MigrationDesign;Trusted_Connection=True;TrustServerCertificate=True;")
            .Options;

        return new StoreDbContext(options);
    }
}
