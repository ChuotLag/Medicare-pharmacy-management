using System.Text;
using MediCarePharmacy.Api.Middleware;
using MediCarePharmacy.Api.Services;
using MediCarePharmacy.Application.Common;
using MediCarePharmacy.Infrastructure;
using MediCarePharmacy.Infrastructure.Auth;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.OpenApi;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddSwaggerGen(options =>
{
    var securityScheme = new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = JwtBearerDefaults.AuthenticationScheme,
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Name = "Authorization",
        Description = "Enter a valid JWT access token."
    };

    options.AddSecurityDefinition(JwtBearerDefaults.AuthenticationScheme, securityScheme);
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference(JwtBearerDefaults.AuthenticationScheme, document, null)] = []
    });
});
builder.Services.AddInfrastructure(builder.Configuration);

var jwtSection = builder.Configuration.GetSection(JwtOptions.SectionName);
var jwtOptions = new JwtOptions
{
    Issuer = jwtSection["Issuer"] ?? string.Empty,
    Audience = jwtSection["Audience"] ?? string.Empty,
    SecretKey = jwtSection["SecretKey"] ?? string.Empty
};

if (string.IsNullOrWhiteSpace(jwtOptions.SecretKey))
{
    throw new InvalidOperationException("JWT secret key is missing.");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidAudience = jwtOptions.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SecretKey)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseMiddleware<TenantResolutionExceptionMiddleware>();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

await app.Services.SeedMasterDatabaseAsync(app.Environment.EnvironmentName);

if (args.Contains("--repair-store-dbs", StringComparer.OrdinalIgnoreCase))
{
    await RepairStoreDatabasesAsync(app.Services);
    return;
}

if (args.Contains("--seed-only", StringComparer.OrdinalIgnoreCase))
{
    return;
}

app.Run();

static async Task RepairStoreDatabasesAsync(IServiceProvider services)
{
    using var scope = services.CreateScope();
    var masterDbContext = scope.ServiceProvider.GetRequiredService<MasterDbContext>();

    var connectionStrings = await masterDbContext.TenantConnectionStrings
        .AsNoTracking()
        .Where(item => item.IsActive)
        .Select(item => item.ConnectionString)
        .ToArrayAsync();

    foreach (var connectionString in connectionStrings)
    {
        await StoreDatabaseMigrator.MigrateOrRepairAsync(connectionString);
    }
}

public partial class Program;
