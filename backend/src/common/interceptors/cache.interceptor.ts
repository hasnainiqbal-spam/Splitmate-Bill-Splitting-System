import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpStatus,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CACHEABLE_KEY, CACHE_EVICT_KEY } from '../decorators';
import { CachePrefix } from '../enums';
import { RedisCacheService } from '../../modules/cache/redis-cache.service';

interface CacheableMeta {
  prefix: CachePrefix;
  ttlSeconds?: number;
}

@Injectable()
export class HttpCacheInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly cache: RedisCacheService,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const userId = req.user?.id || 'anon';

    // Handle cache eviction on mutations
    const evictPrefixes = this.reflector.getAllAndOverride<CachePrefix[]>(CACHE_EVICT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (evictPrefixes && evictPrefixes.length > 0) {
      return next.handle().pipe(
        tap(async () => {
          await Promise.all(
            evictPrefixes.map((prefix) => this.cache.delByPrefix(`${prefix}:${userId}:`)),
          );
        }),
      );
    }

    // Handle cache-aside + ETag validation on GET
    const cacheMeta = this.reflector.getAllAndOverride<CacheableMeta>(CACHEABLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!cacheMeta || req.method !== 'GET') {
      return next.handle();
    }

    const cacheControl = String(req.headers['cache-control'] || '');
    const bypassCache = cacheControl.includes('no-cache') || cacheControl.includes('no-store');
    const cacheKey = `${cacheMeta.prefix}:${userId}:${req.originalUrl}`;

    if (!bypassCache) {
      const cached = await this.cache.get<unknown>(cacheKey);
      if (cached !== null) {
        const etag = this.cache.computeEtag(cached);
        res.setHeader('ETag', etag);
        res.setHeader('Cache-Control', `private, max-age=${cacheMeta.ttlSeconds ?? 60}`);
        res.setHeader('X-Cache', 'HIT');

        if (req.headers['if-none-match'] === etag) {
          res.status(HttpStatus.NOT_MODIFIED);
          return of(undefined);
        }
        return of(cached);
      }
    }

    return next.handle().pipe(
      tap(async (data) => {
        if (data !== undefined) {
          await this.cache.set(cacheKey, data, cacheMeta.ttlSeconds);
          const etag = this.cache.computeEtag(data);
          res.setHeader('ETag', etag);
          res.setHeader('Cache-Control', `private, max-age=${cacheMeta.ttlSeconds ?? 60}`);
          res.setHeader('X-Cache', 'MISS');
        }
      }),
    );
  }
}
