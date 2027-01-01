import {
  SetMetadata,
  createParamDecorator,
  ExecutionContext,
  applyDecorators,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { CachePrefix, UserRole } from '../enums';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const REQUIRE_VERIFIED_EMAIL_KEY = 'requireVerifiedEmail';
export const VERIFY_BOT_KEY = 'verifyBot';
export const CACHEABLE_KEY = 'cacheable';
export const CACHE_EVICT_KEY = 'cacheEvict';

/** Marks a route as accessible without authentication */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restricts a route to specific user roles */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Requires the authenticated user to have verified their email via OTP */
export const RequireVerifiedEmail = () => SetMetadata(REQUIRE_VERIFIED_EMAIL_KEY, true);

/** Enforces robot/CAPTCHA verification on the route */
export const VerifyBot = () => SetMetadata(VERIFY_BOT_KEY, true);

/** Enables Redis cache-aside with optional TTL (seconds) for GET routes */
export const Cacheable = (prefix: CachePrefix, ttlSeconds?: number) =>
  SetMetadata(CACHEABLE_KEY, { prefix, ttlSeconds });

/** Invalidates one or more user-scoped cache prefixes after a successful mutation */
export const CacheEvict = (...prefixes: CachePrefix[]) =>
  SetMetadata(CACHE_EVICT_KEY, prefixes);

/** Extracts the authenticated user (or a specific property) from the request */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);

/** Extracts client IP address respecting reverse proxy headers */
export const ClientIp = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest();
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
});

/** Extracts User-Agent header safely truncated */
export const UserAgent = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest();
  return String(req.headers['user-agent'] || 'unknown').slice(0, 250);
});

/** Composite Swagger decorator for common error responses */
export function ApiStandardResponses() {
  return applyDecorators(
    ApiBadRequestResponse({ description: 'Validation failed or malformed input' }),
    ApiUnauthorizedResponse({ description: 'Authentication required or session expired' }),
    ApiForbiddenResponse({ description: 'Insufficient permissions or unverified email' }),
    ApiTooManyRequestsResponse({ description: 'Rate limit exceeded' }),
  );
}
