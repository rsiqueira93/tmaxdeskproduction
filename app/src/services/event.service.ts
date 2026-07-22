/**
 * EventService - Centralized, decoupled Event Bus.
 * 
 * Implements an Event-Driven pattern where publishers dispatch structured events,
 * and subscribed handlers run side-effects such as email alerts, MS Teams webhooks,
 * logging, SLA calculations, or third-party integrations automatically.
 */

import { EventEmitter } from 'events';
import { auditService } from './audit.service.ts';
import { notificationService } from './notification.service.ts';
import { db } from '../db/index.ts';
import { ticketEvents } from '../db/schema.ts';

export enum AppEventType {
  TicketCreated = 'TicketCreated',
  TicketAssigned = 'TicketAssigned',
  TicketClosed = 'TicketClosed',
  TicketCommentAdded = 'TicketCommentAdded',
  TicketPriorityChanged = 'TicketPriorityChanged',
  TicketCategoryChanged = 'TicketCategoryChanged',
  TicketCompanyChanged = 'TicketCompanyChanged',
  TicketStatusChanged = 'TicketStatusChanged',
  TicketReopened = 'TicketReopened',
  TicketResolved = 'TicketResolved',
  TicketSlaViolated = 'TicketSlaViolated',
  TicketAttachmentUploaded = 'TicketAttachmentUploaded',
  AgentCreated = 'AgentCreated',
  AgentDisabled = 'AgentDisabled',
  CompanyCreated = 'CompanyCreated',
}

export interface AppEventPayload {
  type: AppEventType;
  actorEmail: string;
  timestamp: string;
  data: any;
}

class EventService extends EventEmitter {
  constructor() {
    super();
    // Register Default Event Side-Effects & Event Handlers
    this.registerDefaultHandlers();
  }

  /**
   * Dispatch an event to all subscribers asynchronously
   */
  public dispatch(type: AppEventType, actorEmail: string, data: any): void {
    const payload: AppEventPayload = {
      type,
      actorEmail: actorEmail ? actorEmail.toLowerCase().trim() : 'system',
      timestamp: new Date().toISOString(),
      data,
    };

    // Emit event asynchronously
    setImmediate(() => {
      this.emit(type, payload);
    });
  }

  /**
   * Bind event channels to default handlers (audit logs, emails, slack, etc.)
   */
  private registerDefaultHandlers(): void {
    // Audit Logging handler for all events
    Object.values(AppEventType).forEach((eventType) => {
      this.on(eventType, (event: AppEventPayload) => {
        auditService.logEvent(
          event.actorEmail,
          `EVENT_${event.type}`,
          true,
          event.data,
          undefined,
          'system-event'
        );
      });
    });

    // Custom Handler: Ticket Closed Email/Notification
    this.on(AppEventType.TicketClosed, async (event: AppEventPayload) => {
      const { ticketId, contactEmail, title } = event.data;
      if (contactEmail) {
        await notificationService.notify('email', {
          to: contactEmail,
          subject: `Chamado #${ticketId} resolvido: ${title}`,
          body: `Olá,\n\nO seu chamado #${ticketId} ("${title}") foi finalizado com sucesso por nossa equipe de atendimento.\n\nCaso tenha novas dúvidas, sinta-se à vontade para entrar em contato.\n\nAtenciosamente,\nTmax Desk Enterprise`,
        });
      }
    });

    // Custom Handler: Ticket Assigned Teams integration (Stub / logs for teams)
    this.on(AppEventType.TicketAssigned, async (event: AppEventPayload) => {
      const { ticketId, agentName, title } = event.data;
      await notificationService.notify('teams', {
        to: 'teams-channel',
        subject: `Chamado #${ticketId} Atribuído`,
        body: `O chamado #${ticketId} ("${title}") foi atribuído ao agente ${agentName}.`,
      });
    });

    // Ticket Corporate History DB Handler
    const ticketEventTypes = [
      AppEventType.TicketCreated,
      AppEventType.TicketAssigned,
      AppEventType.TicketClosed,
      AppEventType.TicketCommentAdded,
      AppEventType.TicketPriorityChanged,
      AppEventType.TicketCategoryChanged,
      AppEventType.TicketCompanyChanged,
      AppEventType.TicketStatusChanged,
      AppEventType.TicketReopened,
      AppEventType.TicketResolved,
      AppEventType.TicketSlaViolated,
      AppEventType.TicketAttachmentUploaded,
    ];

    ticketEventTypes.forEach((type) => {
      this.on(type, async (event: AppEventPayload) => {
        try {
          const { ticketId, description, prevValue, newValue, actorName } = event.data;
          if (ticketId) {
            await db.insert(ticketEvents).values({
              ticketId: typeof ticketId === 'string' ? parseInt(ticketId) : ticketId,
              eventType: event.type,
              actorName: actorName || event.actorEmail || 'Sistema',
              description: description || `Ação ${event.type} registrada pelo sistema`,
              previousValue: prevValue ? (typeof prevValue === 'object' ? JSON.stringify(prevValue) : String(prevValue)) : null,
              newValue: newValue ? (typeof newValue === 'object' ? JSON.stringify(newValue) : String(newValue)) : null,
              createdAt: new Date(),
            });
          }
        } catch (err) {
          console.error(`Failed to record ticket event for type ${event.type}:`, err);
        }
      });
    });
  }
}

export const eventService = new EventService();
export default eventService;
