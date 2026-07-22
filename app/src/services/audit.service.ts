/**
 * AuditService - Centralized activity logging engine.
 * 
 * Tracks system modifications, authorization states, authentication flows,
 * status transitions, and other mission-critical actions.
 * Configured to run asynchronously, avoiding blocking key database transactions.
 */

import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';

export interface AuditLogEntry {
  timestamp: string;
  userId?: string;
  email: string;
  userType: string;
  action: string;
  details: any;
  success: boolean;
}

class AuditService {
  /**
   * Log a security or business event
   */
  public async logEvent(
    email: string,
    action: string,
    success: boolean,
    details: any = null,
    userId?: string,
    userType: string = 'unknown',
    ip?: string,
    browser?: string
  ): Promise<void> {
    const entry: AuditLogEntry = {
      timestamp: new Date().toISOString(),
      userId,
      email: email ? email.toLowerCase().trim() : 'anonymous',
      userType,
      action,
      details,
      success,
    };

    // Print to server console for container monitoring (standard in Cloud Run/Kubernetes log aggregators)
    const statusText = success ? 'SUCCESS' : 'DENIED/FAILED';
    console.log(
      `[AUDIT][${entry.timestamp}][${statusText}] Email: ${entry.email} (${entry.userType}) | Action: ${entry.action} | Details: ${
        details ? JSON.stringify(details) : 'None'
      }`
    );

    try {
      // Get IP and browser from arguments or details
      const logIp = ip || (details && details.ip) || null;
      const logBrowser = browser || (details && details.browser) || null;
      
      let prevVal: string | null = null;
      let newVal: string | null = null;
      let recordAffected: string | null = null;

      if (details) {
        if (details.previousValue) prevVal = typeof details.previousValue === 'object' ? JSON.stringify(details.previousValue) : String(details.previousValue);
        if (details.newValue) newVal = typeof details.newValue === 'object' ? JSON.stringify(details.newValue) : String(details.newValue);
        if (details.recordAffected) recordAffected = String(details.recordAffected);
        else if (details.ticketId) recordAffected = `Ticket #${details.ticketId}`;
        else if (details.agentId) recordAffected = `Agent ${details.agentId}`;
        else if (details.contactId) recordAffected = `Contact ${details.contactId}`;
      }

      await db.insert(auditLogs).values({
        responsibleUser: `${entry.email} (${entry.userType})`,
        action: entry.action,
        affectedRecord: recordAffected,
        previousValue: prevVal,
        newValue: newVal,
        ip: logIp,
        browser: logBrowser,
        createdAt: new Date(),
      });
    } catch (err) {
      console.error('Failed to write to audit_logs database table:', err);
    }
  }
}

export const auditService = new AuditService();
