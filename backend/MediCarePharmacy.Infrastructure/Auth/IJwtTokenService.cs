using MediCarePharmacy.Application.Auth;

namespace MediCarePharmacy.Infrastructure.Auth;

public interface IJwtTokenService
{
    (string Token, DateTimeOffset ExpiresAt) CreateToken(CurrentUserResponse user);
}
