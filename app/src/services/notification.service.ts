/**
 * NotificationService - Multi-channel enterprise notification manager.
 * 
 * Supports extensible provider adapters.
 * Prepared for email (SMTP, current), Microsoft Teams, WhatsApp, Push, SMS, and Webhooks.
 */

export interface NotificationPayload {
  to: string;
  subject: string;
  body: string;
  variables?: Record<string, string>;
  options?: any;
}

export interface NotificationProvider {
  name: string;
  send(payload: NotificationPayload): Promise<{ success: boolean; messageId?: string; error?: string }>;
}

import { emailService } from './email.service.ts';

class EmailNotificationProvider implements NotificationProvider {
  public name = 'email';

  public async send(payload: NotificationPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      let finalBody = payload.body;
      if (payload.variables) {
        finalBody = emailService.replaceVariables(payload.body, payload.variables);
      }
      
      const res = await emailService.sendNotificationEmail(
        payload.to,
        payload.subject,
        finalBody,
        payload.options
      );
      
      return {
        success: res.success,
        messageId: res.messageId,
        error: res.error,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || String(err),
      };
    }
  }
}

// Enterprise Adapters (Mocked/Prepared for Future Expansion)
class MicrosoftTeamsProvider implements NotificationProvider {
  public name = 'teams';
  public async send(payload: NotificationPayload): Promise<{ success: boolean; error?: string }> {
    console.log(`[TEAMS NOTIFICATION] Sent payload to Microsoft Teams channel: ${payload.subject}`);
    return { success: true };
  }
}

class WhatsAppProvider implements NotificationProvider {
  public name = 'whatsapp';
  public async send(payload: NotificationPayload): Promise<{ success: boolean; error?: string }> {
    console.log(`[WHATSAPP NOTIFICATION] Sent text to ${payload.to}`);
    return { success: true };
  }
}

class NotificationService {
  private providers: Map<string, NotificationProvider> = new Map();

  constructor() {
    // Register active channels
    this.registerProvider(new EmailNotificationProvider());
    this.registerProvider(new MicrosoftTeamsProvider());
    this.registerProvider(new WhatsAppProvider());
  }

  public registerProvider(provider: NotificationProvider): void {
    this.providers.set(provider.name, provider);
  }

  /**
   * Broadcast/Send notifications across one or multiple registered channels
   */
  public async notify(channel: string, payload: NotificationPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const provider = this.providers.get(channel);
    if (!provider) {
      return {
        success: false,
        error: `Notification provider for channel '${channel}' is not registered.`
      };
    }

    return provider.send(payload);
  }

  /**
   * Multi-channel broadcast helper
   */
  public async broadcast(channels: string[], payload: NotificationPayload): Promise<Record<string, { success: boolean; error?: string }>> {
    const results: Record<string, { success: boolean; error?: string }> = {};
    
    for (const channel of channels) {
      const res = await this.notify(channel, payload);
      results[channel] = { success: res.success, error: res.error };
    }

    return results;
  }
}

export const notificationService = new NotificationService();
