/// <reference types="node" />

type Level = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/**
 * Minimal structured logger.
 * Rule (privacy): never pass message bodies, patient names, phones, e-mails,
 * tokens or any other personal/health data as log context.
 */
export class Logger {
  constructor(
    private readonly scope: string,
    private readonly minLevel: Level = 'info',
  ) {}

  private write(level: Level, message: string, context?: Record<string, unknown>): void {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.minLevel]) return;
    const line = {
      ts: new Date().toISOString(),
      level,
      scope: this.scope,
      message,
      ...(context ? { context } : {}),
    };
    const sink = level === 'error' || level === 'warn' ? console.error : console.log;
    sink(JSON.stringify(line));
  }

  child(scope: string): Logger {
    return new Logger(`${this.scope}:${scope}`, this.minLevel);
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.write('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.write('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.write('warn', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.write('error', message, context);
  }
}
