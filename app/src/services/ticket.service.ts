import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export class TicketService {
  /**
   * Retrieves all tickets from the database
   */
  public async getTickets() {
    return repo.getTickets();
  }

  /**
   * Retrieves all ticket replies
   */
  public async getReplies() {
    return repo.getReplies();
  }

  /**
   * Retrieves all attachments
   */
  public async getAttachments() {
    return repo.getAttachments();
  }

  /**
   * Saves or updates a ticket with references to contact and agent UUIDs
   */
  public async saveTicket(ticket: any, contactUuid: string, agentUuid: string | null) {
    return repo.saveTicket(ticket, contactUuid, agentUuid);
  }

  /**
   * Deletes a ticket by ID
   */
  public async deleteTicket(id: number) {
    return repo.deleteTicket(id);
  }

  /**
   * Saves/adds a reply to a ticket
   */
  public async saveReply(reply: any, ticketId: number) {
    return repo.saveReply(reply, ticketId);
  }

  /**
   * Deletes an attachment by ID
   */
  public async deleteAttachment(id: number) {
    return repo.deleteAttachment(id);
  }

  /**
   * Saves/registers a new attachment record
   */
  public async saveAttachment(data: any) {
    return repo.saveAttachment(data);
  }
}

export const ticketService = new TicketService();
