import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import type { ApiSuccess } from '@clinicpro/types';

/**
 * Wraps every successful response in the standard envelope:
 * { success: true, data, meta? }
 * Controllers return raw data (or { data, meta } for paginated lists).
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((result: unknown) => {
        if (result && typeof result === 'object' && 'success' in (result as Record<string, unknown>)) {
          return result;
        }
        if (result && typeof result === 'object' && 'data' in (result as Record<string, unknown>) && 'meta' in (result as Record<string, unknown>)) {
          const { data, meta } = result as { data: unknown; meta: unknown };
          const envelope: ApiSuccess<unknown> = { success: true, data, meta: meta as ApiSuccess<unknown>['meta'] };
          return envelope;
        }
        const envelope: ApiSuccess<unknown> = { success: true, data: result ?? null };
        return envelope;
      }),
    );
  }
}
