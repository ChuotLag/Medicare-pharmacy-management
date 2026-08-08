using System.Collections.Concurrent;
using System.Data;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Data;

public static class StoreDatabaseMigrator
{
    private const string InitialStoreMigrationId = "20260701073339_InitialStoreDb";
    private const string EfProductVersion = "10.0.9";

    private static readonly ConcurrentDictionary<string, bool> MigratedConnections = new(StringComparer.OrdinalIgnoreCase);

    private static readonly IReadOnlyCollection<(string Table, string Column)> ExpectedColumns =
    [
        ("Categories", "Id"),
        ("Categories", "Name"),
        ("Categories", "Description"),
        ("Categories", "ImageUrl"),
        ("Categories", "IsActive"),
        ("Categories", "CreatedAt"),
        ("Categories", "UpdatedAt"),
        ("Products", "Id"),
        ("Products", "Name"),
        ("Products", "Description"),
        ("Products", "Price"),
        ("Products", "ImageUrl"),
        ("Products", "Barcode"),
        ("Products", "CategoryId"),
        ("Products", "IsActive"),
        ("Products", "IsPrescriptionRequired"),
        ("Products", "CreatedAt"),
        ("Products", "UpdatedAt"),
        ("InventoryBatches", "Id"),
        ("InventoryBatches", "ProductId"),
        ("InventoryBatches", "BatchNumber"),
        ("InventoryBatches", "Quantity"),
        ("InventoryBatches", "ImportPrice"),
        ("InventoryBatches", "SellingPrice"),
        ("InventoryBatches", "ManufactureDate"),
        ("InventoryBatches", "ExpiryDate"),
        ("InventoryBatches", "LowStockThreshold"),
        ("InventoryBatches", "IsActive"),
        ("InventoryBatches", "CreatedAt"),
        ("InventoryBatches", "UpdatedAt"),
        ("Customers", "Id"),
        ("Customers", "FullName"),
        ("Customers", "PhoneNumber"),
        ("Customers", "Address"),
        ("Customers", "Note"),
        ("Customers", "IsActive"),
        ("Customers", "CreatedAt"),
        ("Customers", "UpdatedAt"),
        ("Orders", "Id"),
        ("Orders", "CustomerId"),
        ("Orders", "CustomerName"),
        ("Orders", "CustomerPhone"),
        ("Orders", "CustomerAddress"),
        ("Orders", "OrderCode"),
        ("Orders", "Status"),
        ("Orders", "PrescriptionReviewStatus"),
        ("Orders", "TotalAmount"),
        ("Orders", "PaidAmount"),
        ("Orders", "Note"),
        ("Orders", "PatientClinicalNote"),
        ("Orders", "CreatedByUserId"),
        ("Orders", "CreatedAt"),
        ("Orders", "CompletedAt"),
        ("Orders", "CancelledAt"),
        ("OrderItems", "Id"),
        ("OrderItems", "OrderId"),
        ("OrderItems", "ProductId"),
        ("OrderItems", "ProductName"),
        ("OrderItems", "Quantity"),
        ("OrderItems", "UnitPrice"),
        ("OrderItems", "TotalPrice"),
        ("OrderItems", "IsPrescriptionRequired"),
        ("Prescriptions", "Id"),
        ("Prescriptions", "OrderId"),
        ("Prescriptions", "CustomerId"),
        ("Prescriptions", "DoctorId"),
        ("Prescriptions", "PrescriptionImageUrl"),
        ("Prescriptions", "ReviewStatus"),
        ("Prescriptions", "DoctorNote"),
        ("Prescriptions", "ReviewedAt"),
        ("Prescriptions", "CreatedAt"),
        ("PrescriptionItems", "Id"),
        ("PrescriptionItems", "PrescriptionId"),
        ("PrescriptionItems", "ProductId"),
        ("PrescriptionItems", "ProductName"),
        ("PrescriptionItems", "Quantity"),
        ("PrescriptionItems", "Note"),
        ("ElectronicInvoices", "Id"),
        ("ElectronicInvoices", "OrderId"),
        ("ElectronicInvoices", "InvoiceNumber"),
        ("ElectronicInvoices", "InvoiceCode"),
        ("ElectronicInvoices", "ProviderName"),
        ("ElectronicInvoices", "InvoiceUrl"),
        ("ElectronicInvoices", "IssuedAt"),
        ("ElectronicInvoices", "Status"),
        ("ElectronicInvoices", "Note"),
        ("ElectronicInvoices", "RawResponseJson"),
        ("ElectronicInvoices", "CreatedAt"),
        ("ElectronicInvoices", "UpdatedAt"),
        ("StoreSettings", "Id"),
        ("StoreSettings", "StoreDisplayName"),
        ("StoreSettings", "StoreAddress"),
        ("StoreSettings", "StorePhoneNumber"),
        ("StoreSettings", "StoreEmail"),
        ("StoreSettings", "TaxCode"),
        ("StoreSettings", "LicenseNumber"),
        ("StoreSettings", "LogoUrl"),
        ("StoreSettings", "ReceiptFooter"),
        ("StoreSettings", "ReceiptNote"),
        ("StoreSettings", "LowStockDefaultThreshold"),
        ("StoreSettings", "NearExpiryWarningDays"),
        ("StoreSettings", "CreatedAt"),
        ("StoreSettings", "UpdatedAt")
    ];

    public static async Task MigrateOrRepairAsync(string connectionString, CancellationToken cancellationToken = default)
    {
        if (MigratedConnections.ContainsKey(connectionString))
        {
            return;
        }

        var options = new DbContextOptionsBuilder<StoreDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        await using var dbContext = new StoreDbContext(options);

        if (!await dbContext.Database.CanConnectAsync(cancellationToken))
        {
            await dbContext.Database.MigrateAsync(cancellationToken);
            await RepairKnownSchemaDriftAsync(dbContext, cancellationToken);
            await ValidateSchemaAsync(dbContext, cancellationToken);
            MigratedConnections[connectionString] = true;
            return;
        }

        var hasCategories = await TableExistsAsync(dbContext, "Categories", cancellationToken);
        var hasMigrationHistory = await TableExistsAsync(dbContext, "__EFMigrationsHistory", cancellationToken);

        if (hasCategories && !hasMigrationHistory)
        {
            await RepairEnsureCreatedDatabaseAsync(dbContext, cancellationToken);
            await dbContext.Database.MigrateAsync(cancellationToken);
        }
        else
        {
            await dbContext.Database.MigrateAsync(cancellationToken);
        }

        await RepairKnownSchemaDriftAsync(dbContext, cancellationToken);
        await ValidateSchemaAsync(dbContext, cancellationToken);
        MigratedConnections[connectionString] = true;
    }

    private static async Task RepairEnsureCreatedDatabaseAsync(StoreDbContext dbContext, CancellationToken cancellationToken)
    {
        await dbContext.Database.ExecuteSqlRawAsync(
            """
            IF COL_LENGTH(N'Categories', N'ImageUrl') IS NULL
            BEGIN
                ALTER TABLE [Categories] ADD [ImageUrl] nvarchar(1000) NULL;
            END;
            """,
            cancellationToken);

        await dbContext.Database.ExecuteSqlRawAsync(
            $"""
            IF OBJECT_ID(N'[__EFMigrationsHistory]', N'U') IS NULL
            BEGIN
                CREATE TABLE [__EFMigrationsHistory] (
                    [MigrationId] nvarchar(150) NOT NULL,
                    [ProductVersion] nvarchar(32) NOT NULL,
                    CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
                );
            END;

            IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'{InitialStoreMigrationId}')
            BEGIN
                INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
                VALUES (N'{InitialStoreMigrationId}', N'{EfProductVersion}');
            END;
            """,
            cancellationToken);
    }

    private static async Task ValidateSchemaAsync(StoreDbContext dbContext, CancellationToken cancellationToken)
    {
        var missingColumns = new List<string>();

        foreach (var (table, column) in ExpectedColumns)
        {
            if (!await ColumnExistsAsync(dbContext, table, column, cancellationToken))
            {
                missingColumns.Add($"{table}.{column}");
            }
        }

        if (missingColumns.Count > 0)
        {
            throw new InvalidOperationException($"StoreDb schema is missing columns: {string.Join(", ", missingColumns)}.");
        }
    }

    private static async Task RepairKnownSchemaDriftAsync(
        StoreDbContext dbContext,
        CancellationToken cancellationToken)
    {
        await dbContext.Database.ExecuteSqlRawAsync(
            """
            IF OBJECT_ID(N'[Orders]', N'U') IS NOT NULL
               AND COL_LENGTH(N'Orders', N'PatientClinicalNote') IS NULL
            BEGIN
                ALTER TABLE [Orders]
                ADD [PatientClinicalNote] nvarchar(2000) NULL;
            END;
            """,
            cancellationToken);
    }

    private static async Task<bool> TableExistsAsync(StoreDbContext dbContext, string tableName, CancellationToken cancellationToken)
    {
        var result = await ExecuteScalarAsync(
            dbContext,
            "SELECT CASE WHEN OBJECT_ID(@tableName, N'U') IS NULL THEN 0 ELSE 1 END;",
            ("@tableName", tableName),
            cancellationToken);

        return Convert.ToInt32(result) == 1;
    }

    private static async Task<bool> ColumnExistsAsync(
        StoreDbContext dbContext,
        string tableName,
        string columnName,
        CancellationToken cancellationToken)
    {
        var result = await ExecuteScalarAsync(
            dbContext,
            "SELECT CASE WHEN COL_LENGTH(@tableName, @columnName) IS NULL THEN 0 ELSE 1 END;",
            ("@tableName", tableName),
            ("@columnName", columnName),
            cancellationToken);

        return Convert.ToInt32(result) == 1;
    }

    private static async Task<object?> ExecuteScalarAsync(
        StoreDbContext dbContext,
        string sql,
        (string Name, object Value) parameter,
        CancellationToken cancellationToken)
    {
        return await ExecuteScalarAsync(dbContext, sql, [parameter], cancellationToken);
    }

    private static async Task<object?> ExecuteScalarAsync(
        StoreDbContext dbContext,
        string sql,
        (string Name, object Value) firstParameter,
        (string Name, object Value) secondParameter,
        CancellationToken cancellationToken)
    {
        return await ExecuteScalarAsync(dbContext, sql, [firstParameter, secondParameter], cancellationToken);
    }

    private static async Task<object?> ExecuteScalarAsync(
        StoreDbContext dbContext,
        string sql,
        IReadOnlyCollection<(string Name, object Value)> parameters,
        CancellationToken cancellationToken)
    {
        var connection = dbContext.Database.GetDbConnection();
        if (connection.State != ConnectionState.Open)
        {
            await connection.OpenAsync(cancellationToken);
        }

        await using var command = connection.CreateCommand();
        command.CommandText = sql;

        foreach (var (name, value) in parameters)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = name;
            parameter.Value = value;
            command.Parameters.Add(parameter);
        }

        return await command.ExecuteScalarAsync(cancellationToken);
    }
}
