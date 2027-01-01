import { PipeTransform, Injectable, ArgumentMetadata } from '@nestjs/common';
import * as sanitizeHtml from 'sanitize-html';

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively sanitizes incoming string inputs to strip HTML/XSS payloads,
 * trim whitespace, and block prototype-pollution keys.
 */
@Injectable()
export class SanitizePipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === 'custom') {
      return value;
    }
    return this.sanitizeValue(value);
  }

  private sanitizeValue(val: unknown): unknown {
    if (typeof val === 'string') {
      const cleaned = sanitizeHtml(val, {
        allowedTags: [],
        allowedAttributes: {},
      });
      return cleaned.trim();
    }

    if (Array.isArray(val)) {
      return val.map((item) => this.sanitizeValue(item));
    }

    if (val !== null && typeof val === 'object') {
      const sanitizedObj: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(val)) {
        if (BLOCKED_KEYS.has(key)) continue;
        sanitizedObj[key] = this.sanitizeValue(item);
      }
      return sanitizedObj;
    }

    return val;
  }
}
