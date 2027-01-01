import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as crypto from 'crypto';
import { VERIFY_BOT_KEY } from '../decorators';

@Injectable()
export class BotCheckGuard implements CanActivate {
  private readonly logger = new Logger(BotCheckGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const shouldVerify = this.reflector.getAllAndOverride<boolean>(VERIFY_BOT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!shouldVerify) return true;

    const enabled = this.config.get<boolean>('botCheck.enabled', true);
    if (!enabled) return true;

    const req = context.switchToHttp().getRequest();
    const body = req.body || {};

    // Honeypot check: automated bots often fill hidden fields
    if (body.website || body.honeypot) {
      throw new BadRequestException('Automated submission detected.');
    }

    const turnstileSecret = this.config.get<string>('botCheck.turnstileSecret', '');
    const recaptchaSecret = this.config.get<string>('botCheck.recaptchaSecret', '');

    if (turnstileSecret) {
      const token = String(body.botToken || body.cfTurnstileResponse || '');
      if (!token) throw new BadRequestException('Please complete the robot verification check.');
      const ok = await this.verifyTurnstile(turnstileSecret, token, req.ip);
      if (!ok) throw new BadRequestException('Robot verification failed. Please try again.');
      return true;
    }

    if (recaptchaSecret) {
      const token = String(body.botToken || body.recaptchaToken || '');
      if (!token) throw new BadRequestException('Please complete the robot verification check.');
      const ok = await this.verifyRecaptcha(recaptchaSecret, token, req.ip);
      if (!ok) throw new BadRequestException('Robot verification failed. Please try again.');
      return true;
    }

    // Fast 1-click human verification (checkbox + interaction timing)
    if (body.botHumanChecked === true) {
      const interactionMs = Number(body.botInteractionMs ?? 0);
      if (interactionMs < 300) {
        throw new BadRequestException('Submission was too fast. Please try again.');
      }
      return true;
    }

    // Fallback: Built-in HMAC-signed challenge verification (if used by API clients)
    const challengeToken = String(body.botChallengeToken || '');
    const challengeAnswer = String(body.botChallengeAnswer || '').trim();
    if (!challengeToken || !challengeAnswer) {
      throw new BadRequestException('Please confirm you are not a robot.');
    }

    if (!this.verifySignedChallenge(challengeToken, challengeAnswer)) {
      throw new BadRequestException('Incorrect human verification answer. Please try again.');
    }

    return true;
  }

  private verifySignedChallenge(token: string, answer: string): boolean {
    try {
      const [payloadB64, sig] = token.split('.');
      if (!payloadB64 || !sig) return false;
      const secret = this.config.get<string>('auth.jwtSecret', '');
      const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
      if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
        return false;
      }
      const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        answerHash: string;
        exp: number;
      };
      if (Date.now() > payload.exp) return false;
      const providedHash = crypto.createHash('sha256').update(answer).digest('hex');
      return crypto.timingSafeEqual(Buffer.from(providedHash), Buffer.from(payload.answerHash));
    } catch {
      return false;
    }
  }

  private async verifyTurnstile(secret: string, token: string, ip?: string): Promise<boolean> {
    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token, remoteip: ip || '' }),
      });
      const data = (await res.json()) as { success?: boolean };
      return Boolean(data.success);
    } catch (err) {
      this.logger.warn(`Turnstile verification error: ${(err as Error).message}`);
      return false;
    }
  }

  private async verifyRecaptcha(secret: string, token: string, ip?: string): Promise<boolean> {
    try {
      const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token, remoteip: ip || '' }),
      });
      const data = (await res.json()) as { success?: boolean; score?: number };
      return Boolean(data.success) && (data.score === undefined || data.score >= 0.5);
    } catch (err) {
      this.logger.warn(`reCAPTCHA verification error: ${(err as Error).message}`);
      return false;
    }
  }
}
