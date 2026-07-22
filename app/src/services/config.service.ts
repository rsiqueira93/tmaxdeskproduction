/**
 * ConfigService - Centralized Configuration System
 * 
 * Prepares the architecture for system-wide enterprise settings:
 * SMTP, Session limits, Security headers, Upload limits, AI Configuration (Gemini),
 * SLA settings, and Integrations (Teams, WhatsApp, Webhooks).
 */

export interface SmtpConfig {
  host?: string;
  port?: number;
  user?: string;
  pass?: string;
  from?: string;
  rejectUnauthorized: boolean;
}

export interface SessionConfig {
  secret: string;
  maxAge: number; // in ms
  secure: boolean;
  sameSite: 'lax' | 'strict' | 'none';
}

export interface UploadConfig {
  maxFileSize: number; // in bytes
  allowedExtensions: string[];
}

export interface AiConfig {
  enabled: boolean;
  apiKey?: string;
  model: string;
}

export interface SlaConfig {
  enabled: boolean;
  responseTimeHours: number;
  resolutionTimeHours: number;
}

export interface IntegrationConfig {
  whatsappEnabled: boolean;
  teamsWebhookUrl?: string;
  teamsEnabled: boolean;
  whatsappWebhookUrl?: string;
}

class ConfigService {
  /**
   * Get SMTP setup from environment variables with safe defaults
   */
  public getSmtpConfig(): SmtpConfig {
    return {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from: process.env.SMTP_FROM || 'ticket.consultoria@tmax.com.br',
      rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false',
    };
  }

  /**
   * Get Session management settings
   */
  public getSessionConfig(): SessionConfig {
    return {
      secret: process.env.SESSION_SECRET || 'tmax-desk-enterprise-super-secret-key-13579',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    };
  }

  /**
   * Get File Upload settings
   */
  public getUploadConfig(): UploadConfig {
    return {
      maxFileSize: 20 * 1024 * 1024, // 20 MB
      allowedExtensions: [
        '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp',
        '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'
      ],
    };
  }

  /**
   * Get Gemini AI Assistant settings
   */
  public getAiConfig(): AiConfig {
    return {
      enabled: !!process.env.GEMINI_API_KEY,
      apiKey: process.env.GEMINI_API_KEY,
      model: 'gemini-1.5-flash',
    };
  }

  /**
   * Get default SLA settings
   */
  public getSlaConfig(): SlaConfig {
    return {
      enabled: true,
      responseTimeHours: 4,
      resolutionTimeHours: 24,
    };
  }

  /**
   * Get active enterprise integrations config
   */
  public getIntegrationConfig(): IntegrationConfig {
    return {
      whatsappEnabled: false,
      teamsEnabled: false,
      teamsWebhookUrl: process.env.TEAMS_WEBHOOK_URL,
      whatsappWebhookUrl: process.env.WHATSAPP_WEBHOOK_URL,
    };
  }
}

export const configService = new ConfigService();
