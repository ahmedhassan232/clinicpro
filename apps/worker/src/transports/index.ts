import { randomUUID } from 'node:crypto';
import type { AppConfig } from '@clinicpro/config';
import { Logger } from '../logger';

export type OutboundChannel = 'EMAIL' | 'SMS' | 'WHATSAPP';

export interface OutboundMessage {
  channel: OutboundChannel;
  /** Destination address. Never logged. */
  to: string;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface DeliveryResult {
  providerRef: string;
}

export interface NotificationTransport {
  readonly channel: OutboundChannel;
  readonly provider: string;
  send(message: OutboundMessage): Promise<DeliveryResult>;
}

/**
 * Development/staging transport: records the delivery attempt without leaving
 * the process. It deliberately logs only non-identifying metadata.
 */
export class LoggingTransport implements NotificationTransport {
  readonly provider = 'log';

  constructor(
    readonly channel: OutboundChannel,
    private readonly log: Logger,
  ) {}

  async send(message: OutboundMessage): Promise<DeliveryResult> {
    const providerRef = `log-${randomUUID()}`;
    this.log.info('outbound message accepted by log transport', {
      channel: this.channel,
      providerRef,
      bodyLength: message.body.length,
    });
    return { providerRef };
  }
}

export type TransportRegistry = Partial<Record<OutboundChannel, NotificationTransport>>;

/**
 * Builds the transport registry from configuration.
 * A channel with no configured provider is intentionally absent, so the
 * delivery job can mark the notification FAILED with an explicit reason
 * instead of pretending the message was delivered.
 */
export function createTransportRegistry(config: AppConfig, log: Logger): TransportRegistry {
  const registry: TransportRegistry = {};
  if (config.EMAIL_PROVIDER === 'log') registry.EMAIL = new LoggingTransport('EMAIL', log.child('email'));
  if (config.SMS_PROVIDER === 'log') registry.SMS = new LoggingTransport('SMS', log.child('sms'));
  if (config.WHATSAPP_PROVIDER === 'log') registry.WHATSAPP = new LoggingTransport('WHATSAPP', log.child('whatsapp'));
  return registry;
}
