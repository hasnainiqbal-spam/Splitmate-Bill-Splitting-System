import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IS_PUBLIC_KEY } from '../decorators';
import { CachePrefix } from '../enums';
import { Session, User } from '../../entities';
import { RedisCacheService } from '../../modules/cache/redis-cache.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly cache: RedisCacheService,
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const sessionId = this.extractSessionId(req);

    if (sessionId) {
      const user = await this.validateSession(sessionId);
      if (user) {
        req.user = user;
        req.sessionId = sessionId;
        return true;
      }
    }

    const bearer = this.extractBearerToken(req);
    if (bearer) {
      try {
        const payload = await this.jwtService.verifyAsync<{ sub: string; sid?: string }>(bearer);
        if (payload.sid) {
          const user = await this.validateSession(payload.sid);
          if (user) {
            req.user = user;
            req.sessionId = payload.sid;
            return true;
          }
        } else if (payload.sub) {
          const user = await this.userRepo.findOne({ where: { id: payload.sub } });
          if (user) {
            req.user = user;
            return true;
          }
        }
      } catch {
        throw new UnauthorizedException('Invalid or expired authentication token.');
      }
    }

    throw new UnauthorizedException('Please sign in to continue.');
  }

  private extractSessionId(req: any): string | null {
    return req.cookies?.sid || null;
  }

  private extractBearerToken(req: any): string | null {
    const auth = req.headers?.authorization;
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      return auth.slice(7).trim();
    }
    return null;
  }

  private async validateSession(sessionId: string): Promise<User | null> {
    const cacheKey = `${CachePrefix.SESSION}:${sessionId}`;
    const cachedUserId = await this.cache.get<string>(cacheKey);

    if (cachedUserId) {
      const user = await this.userRepo.findOne({ where: { id: cachedUserId } });
      if (user) return user;
    }

    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: ['user'],
    });

    if (!session || !session.user) return null;
    if (session.expiresAt.getTime() < Date.now()) {
      await this.sessionRepo.delete({ id: sessionId });
      await this.cache.del(cacheKey);
      return null;
    }

    await this.cache.set(cacheKey, session.user.id, 300);
    return session.user;
  }
}
