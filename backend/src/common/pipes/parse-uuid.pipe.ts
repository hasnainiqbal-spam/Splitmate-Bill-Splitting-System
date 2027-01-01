import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { REGEX } from '../constants/regex.constants';

@Injectable()
export class ParseUuidPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const trimmed = String(value ?? '').trim();
    if (!REGEX.UUID.test(trimmed)) {
      throw new BadRequestException('Invalid resource identifier format.');
    }
    return trimmed;
  }
}
