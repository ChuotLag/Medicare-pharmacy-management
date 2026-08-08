using MediCarePharmacy.Application.Auth;
using MediCarePharmacy.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MediCarePharmacy.Infrastructure.Auth;

public sealed class AuthService(
    MasterDbContext masterDbContext,
    IPasswordHasher passwordHasher,
    IJwtTokenService jwtTokenService) : IAuthService
{
    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await masterDbContext.Users
            .Include(item => item.Role)
            .Include(item => item.UserStores)
            .ThenInclude(item => item.Store)
            .FirstOrDefaultAsync(item => item.Email.ToLower() == email, cancellationToken);

        if (user is null || !user.IsActive || !passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            return null;
        }

        user.LastLoginAt = DateTimeOffset.UtcNow;
        await masterDbContext.SaveChangesAsync(cancellationToken);

        var currentUser = MapCurrentUser(user);
        var token = jwtTokenService.CreateToken(currentUser);

        return new AuthResponse(token.Token, token.ExpiresAt, currentUser);
    }

    public async Task<CurrentUserResponse?> GetCurrentUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await masterDbContext.Users
            .AsNoTracking()
            .Include(item => item.Role)
            .Include(item => item.UserStores)
            .ThenInclude(item => item.Store)
            .FirstOrDefaultAsync(item => item.Id == userId && item.IsActive, cancellationToken);

        return user is null ? null : MapCurrentUser(user);
    }

    private static CurrentUserResponse MapCurrentUser(Domain.MasterEntities.User user)
    {
        var stores = user.UserStores
            .Where(item => item.Store is not null && item.Store.IsActive)
            .Select(item => new UserStoreResponse(item.StoreId, item.Store!.Name, item.Store.Code, item.IsDefault))
            .ToArray();

        return new CurrentUserResponse(
            user.Id,
            user.FullName,
            user.Email,
            user.Role?.Name.ToString() ?? string.Empty,
            stores);
    }
}
