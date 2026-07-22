import { Request, Response } from 'express';
import path from 'path';
import { dbService } from '../services/db.service.ts';
import { userService } from '../services/user.service.ts';
import { ticketService } from '../services/ticket.service.ts';
import { permissionService } from '../services/permission.service.ts';
import { auditService } from '../services/audit.service.ts';
import { eventService, AppEventType } from '../services/event.service.ts';
import { attachmentService } from '../services/attachment.service.ts';
import { emailService } from '../services/email.service.ts';
import { AuthenticatedRequest } from '../middleware/auth.middleware.ts';

function getRequestUser(req: any) {
  const email = req.headers['x-user-email'] || req.headers['X-User-Email'];
  const type = req.headers['x-user-type'] || req.headers['X-User-Type'];
  return {
    email: typeof email === 'string' ? email.toLowerCase().trim() : '',
    type: typeof type === 'string' ? type.trim() : ''
  };
}

export class TicketController {
  /**
   * GET /api/tickets - Fetch tickets with appropriate permission scoping
   */
  public async getTickets(req: Request, res: Response) {
    try {
      let list = await ticketService.getTickets();
      const { email, type } = getRequestUser(req);

      if (email && type === 'admin') {
        const agents = await userService.getAgents();
        const agent = agents.find((a) => a.email.toLowerCase() === email.toLowerCase());
        if (agent) {
          const lowerEmail = email.toLowerCase().trim();
          
          // Use centralized permission checking to filter
          const isSpecial = permissionService.isSpecializedAgent(lowerEmail);

          if (isSpecial) {
            const dbContacts = await userService.getContacts();
            const dbContactsMap = new Map(dbContacts.map((c) => [c.id, c]));
            list = list.filter((t: any) => {
              const contact = dbContactsMap.get(t.contactId);
              const companyName = contact ? contact.company : '';
              const hasAccess = permissionService.canViewTicket(
                { id: agent.id, name: agent.name, email: agent.email, type: 'admin', role: agent.role, companiesPermitted: agent.companiesPermitted },
                t,
                companyName
              );
              return hasAccess;
            });
          } else if (agent.role !== 'admin') {
            const dbContacts = await userService.getContacts();
            const dbContactsMap = new Map(dbContacts.map((c) => [c.id, c]));
            list = list.filter((t: any) => {
              const contact = dbContactsMap.get(t.contactId);
              const companyName = contact ? contact.company : '';
              return permissionService.canAccessCompany(
                { id: agent.id, name: agent.name, email: agent.email, type: 'admin', role: agent.role, companiesPermitted: agent.companiesPermitted },
                companyName
              );
            });
          }
        }
      }
      return res.json(list);
    } catch (err: any) {
      console.error('getTickets failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/tickets - Create a new ticket (standard JSON)
   */
  public async createTicket(req: Request, res: Response) {
    try {
      let { ticket, contactUuid, agentUuid } = req.body;
      const { email } = getRequestUser(req);

      // Auto-assign Roberta Alonso for Filtros Brasil company + Problemas com ToTvs / Ticket category
      if (contactUuid && ticket && ticket.cat === 'Problemas com ToTvs / Ticket') {
        const contacts = await userService.getContacts();
        const contactObj = contacts.find((c) => c.id === contactUuid);
        if (contactObj && contactObj.company === 'Filtros Brasil') {
          const agents = await userService.getAgents();
          const roberta = agents.find((a) => a.email.toLowerCase() === 'roberta@mastersae.com.br');
          if (roberta) {
            agentUuid = roberta.id;
            ticket.agent = roberta.id;
            ticket.group = roberta.group || 'MASTERSAE';
          }
        }
      }

      const result = await ticketService.saveTicket(ticket, contactUuid, agentUuid);
      const savedTicket = result[0];

      if (savedTicket) {
        // Dispatch Event for decoupled side effects (email notifications etc)
        eventService.dispatch(AppEventType.TicketCreated, email, {
          ticketId: savedTicket.id,
          title: savedTicket.title,
          desc: savedTicket.desc || '',
          cat: savedTicket.cat || 'Geral',
          contactUuid,
          agentUuid,
        });

        // Trigger old flow for direct notification (compatibility check)
        userService.getContacts()
          .then((contacts) => {
            const contact = contacts.find((c) => c.id === contactUuid);
            if (contact && contact.email) {
              emailService.sendTicketCreationEmail(
                {
                  id: savedTicket.id,
                  title: savedTicket.title,
                  desc: savedTicket.desc || '',
                  cat: savedTicket.cat || 'Geral',
                  created: savedTicket.createdAt || new Date(),
                },
                contact.email,
                contact.name
              ).catch((e) => console.error('Failed to send creation email:', e));
            }
          })
          .catch((err) => console.error(err));

        if (agentUuid) {
          userService.getAgents()
            .then((agents) => {
              const agentObj = agents.find((a) => a.id === agentUuid);
              if (agentObj && agentObj.email) {
                const bodyText = `Olá ${agentObj.name},\n\nUm novo chamado foi atribuído automaticamente a você.\n\nChamado #${savedTicket.id}\nAssunto: ${savedTicket.title}\nCategoria: ${savedTicket.cat || 'Geral'}\nStatus: Aberto`;
                emailService.sendNotificationEmail(
                  agentObj.email,
                  `[Tmax Desk] Chamado #${savedTicket.id} atribuído a você`,
                  bodyText,
                  {
                    id: savedTicket.id,
                    title: savedTicket.title,
                    cat: savedTicket.cat || 'Geral',
                    status: 'open',
                    statusLabel: 'Aberto',
                    created: savedTicket.createdAt || new Date(),
                    desc: savedTicket.desc || '',
                  }
                ).catch((e) => console.error('Failed to send auto-assign email:', e));
              }
            });
        }
      }

      return res.json(savedTicket);
    } catch (err: any) {
      console.error('createTicket failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/tickets/upload - Create ticket with attachments using multipart/form-data
   */
  public async createTicketWithAttachments(req: Request, res: Response) {
    try {
      const { title, cat, desc, contactId, prio, status } = req.body;
      const { email: actorEmail, type: actorType } = getRequestUser(req);

      if (!title || !desc || !contactId) {
        return res.status(400).json({ error: 'Título, descrição e ID do contato são obrigatórios.' });
      }

      const contacts = await userService.getContacts();
      const contactObj = contacts.find((c) => c.id === contactId);
      if (!contactObj) {
        return res.status(404).json({ error: 'Contato não encontrado.' });
      }

      let assignedAgentId: string | null = null;
      let assignedGroup: string | null = null;

      if (contactObj.company === 'Filtros Brasil' && cat === 'Problemas com ToTvs / Ticket') {
        const agents = await userService.getAgents();
        const roberta = agents.find((a) => a.email.toLowerCase() === 'roberta@mastersae.com.br');
        if (roberta) {
          assignedAgentId = roberta.id;
          assignedGroup = roberta.group || 'MASTERSAE';
        }
      }

      // Check if actor is an agent
      let agentObj = null;
      if (actorType === 'admin' && actorEmail) {
        const agents = await userService.getAgents();
        agentObj = agents.find(a => a.email.toLowerCase() === actorEmail.toLowerCase());
      }

      const ticketPayload = {
        title,
        cat: cat || 'Outros',
        prio: prio || 'baixa',
        desc,
        status: status || 'open',
        agent: assignedAgentId || '',
        group: assignedGroup || '',
        created: new Date().toISOString(),
        closed: null,
        resolved: null,
        updated: new Date().toISOString(),
        replies: [],
        origin: agentObj ? 'Agente' : 'Portal'
      };

      const result = await ticketService.saveTicket(ticketPayload, contactId, assignedAgentId);
      const savedTicket = result[0];

      if (!savedTicket) {
        return res.status(500).json({ error: 'Falha ao salvar o chamado.' });
      }

      // If actor is an agent, register initial reply in history
      if (agentObj && savedTicket) {
        const creatorText = `Chamado criado por ${agentObj.name} em nome de ${contactObj.name}.`;
        await ticketService.saveReply({
          author: agentObj.name,
          role: 'agent',
          text: creatorText,
          date: new Date()
        }, savedTicket.id);
      }

      // Handle file uploads through AttachmentService (and retro-saving)
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files as Express.Multer.File[]) {
          await ticketService.saveAttachment({
            ticketId: savedTicket.id,
            nomeOriginal: file.originalname,
            nomeArquivo: file.filename,
            extensao: path.extname(file.originalname).toLowerCase(),
            mimeType: file.mimetype,
            tamanho: file.size,
            caminhoArquivo: `/uploads/attachments/${file.filename}`,
            usuarioUpload: contactObj.name || 'Portal',
          });
        }
      }

      // Dispatch ticket created event
      eventService.dispatch(AppEventType.TicketCreated, actorEmail, {
        ticketId: savedTicket.id,
        title: savedTicket.title,
        desc: savedTicket.desc,
        contactId,
        agentId: assignedAgentId,
      });

      // Background notification
      if (contactObj.email) {
        emailService.sendTicketCreationEmail(
          {
            id: savedTicket.id,
            title: savedTicket.title,
            desc: savedTicket.desc || '',
            cat: savedTicket.cat || 'Geral',
            created: savedTicket.createdAt || new Date(),
          },
          contactObj.email,
          contactObj.name
        ).catch((err) => console.error(err));
      }

      if (assignedAgentId) {
        userService.getAgents().then((agents) => {
          const agentObj = agents.find((a) => a.id === assignedAgentId);
          if (agentObj && agentObj.email) {
            const bodyText = `Olá ${agentObj.name},\n\nUm novo chamado com anexos foi atribuído automaticamente a você.\n\nChamado #${savedTicket.id}\nAssunto: ${savedTicket.title}\nCategoria: ${savedTicket.cat || 'Geral'}\nStatus: Aberto`;
            emailService.sendNotificationEmail(
              agentObj.email,
              `[Tmax Desk] Chamado #${savedTicket.id} atribuído a você`,
              bodyText,
              {
                id: savedTicket.id,
                title: savedTicket.title,
                cat: savedTicket.cat || 'Geral',
                status: 'open',
                statusLabel: 'Aberto',
                created: savedTicket.createdAt || new Date(),
                desc: savedTicket.desc || '',
              }
            ).catch((err) => console.error(err));
          }
        });
      }

      const fullDb = await dbService.getFullDb();
      return res.json({ success: true, ticket: savedTicket, db: fullDb });
    } catch (err: any) {
      console.error('createTicketWithAttachments failed:', err);
      return res.status(500).json({ error: err.message || 'Erro interno ao processar upload.' });
    }
  }

  /**
   * POST /api/tickets/bulk-delete - Delete multiple tickets
   */
  public async bulkDelete(req: AuthenticatedRequest, res: Response) {
    try {
      const { ids } = req.body;
      const user = req.user;
      
      if (!user) return res.status(401).json({ error: 'Usuário não identificado.' });

      if (!Array.isArray(ids)) {
        return res.status(400).json({ error: 'IDs deve ser um array.' });
      }

      // Check permission for each ticket before deleting
      const allTickets = await ticketService.getTickets();
      for (const id of ids) {
        const ticket = allTickets.find((t: any) => t.id === parseInt(id));
        if (ticket) {
          const hasPermission = permissionService.canDeleteTicket(user, ticket, '');
          if (!hasPermission) {
             await auditService.logEvent(user.email, 'BULK_DELETE_TICKET_DENIED', false, { ticketId: id }, undefined, user.type);
             return res.status(403).json({ error: `Você não tem permissão para excluir o chamado ${id}.` });
          }
        }
      }

      for (const id of ids) {
        await ticketService.deleteTicket(parseInt(id));
      }

      await auditService.logEvent(user.email, 'BULK_DELETE_TICKETS_SUCCESS', true, { ids }, undefined, user.type);
      return res.json({ success: true });
    } catch (err: any) {
      console.error('bulkDelete failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  /**
   * DELETE /api/tickets/:id - Delete a single ticket
   */
  public async deleteTicket(req: AuthenticatedRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const user = req.user;
      
      if (!user) return res.status(401).json({ error: 'Usuário não identificado.' });

      const allTickets = await ticketService.getTickets();
      const ticket = allTickets.find((t: any) => t.id === id);
      
      if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado.' });

      const hasPermission = permissionService.canDeleteTicket(user, ticket, '');
      
      if (!hasPermission) {
        await auditService.logEvent(user.email, 'DELETE_TICKET_DENIED', false, { ticketId: id }, undefined, user.type);
        return res.status(403).json({ error: 'Você não tem permissão para excluir este chamado.' });
      }

      const result = await ticketService.deleteTicket(id);
      await auditService.logEvent(user.email, 'DELETE_TICKET_SUCCESS', true, { id }, undefined, user.type);
      return res.json({ success: true, deleted: result[0] });
    } catch (err: any) {
      console.error('deleteTicket failed:', err);
      return res.status(500).json({ error: err.message });
    }
  }
}

export const ticketController = new TicketController();
