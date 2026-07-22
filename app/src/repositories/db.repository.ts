import { db } from '../db/index.ts';
import {
  companies,
  departments,
  contacts,
  agents,
  groups,
  categories,
  categoriesByCompany,
  companyCategories,
  tickets,
  replies,
  brand,
  ticketFields,
  notifSettings,
  ticketAttachments,
  slas,
} from '../db/schema.ts';
import { eq, and, desc } from 'drizzle-orm';

export class DbRepository {
  // --- Companies & Departments ---
  async getCompanies() {
    try {
      return await db.select().from(companies);
    } catch (error) {
      console.error('getCompanies failed:', error);
      throw new Error('Failed to load companies from database.', { cause: error });
    }
  }

  async saveCompany(name: string) {
    try {
      return await db
        .insert(companies)
        .values({ name })
        .onConflictDoUpdate({
          target: companies.name,
          set: { name },
        })
        .returning();
    } catch (error) {
      console.error('saveCompany failed:', error);
      throw new Error('Failed to save company.', { cause: error });
    }
  }

  async deleteCompany(id: string) {
    try {
      return await db.delete(companies).where(eq(companies.id, id)).returning();
    } catch (error) {
      console.error('deleteCompany failed:', error);
      throw new Error('Failed to delete company.', { cause: error });
    }
  }

  // --- Contacts ---
  async getContacts() {
    try {
      return await db.select().from(contacts);
    } catch (error) {
      console.error('getContacts failed:', error);
      throw new Error('Failed to load contacts.', { cause: error });
    }
  }

  async saveContact(contact: any) {
    try {
      const values = {
        name: contact.name,
        title: contact.title || null,
        company: contact.company || null,
        email: contact.email,
        phone: contact.phone || null,
        pass: contact.pass,
        passHash: contact.passHash || null,
        color: contact.color || null,
        avatar: contact.avatar || null,
        active: contact.active !== undefined ? contact.active : true,
      };

      if (contact.id && contact.id.startsWith('c') && contact.id.length > 5) {
        // This is a temp client-side ID or we want to insert with custom UUID or let DB generate
        // Let's check if the contact exists by email
        const existing = await db.select().from(contacts).where(eq(contacts.email, contact.email));
        if (existing.length) {
          return await db
            .update(contacts)
            .set(values)
            .where(eq(contacts.id, existing[0].id))
            .returning();
        }
      }

      return await db
        .insert(contacts)
        .values(values)
        .onConflictDoUpdate({
          target: contacts.email,
          set: values,
        })
        .returning();
    } catch (error) {
      console.error('saveContact failed:', error);
      throw new Error('Failed to save contact.', { cause: error });
    }
  }

  async deleteContact(id: string) {
    try {
      // Cascade delete tickets for this contact to avoid foreign key violation
      await db.delete(tickets).where(eq(tickets.contactId, id));
      return await db.delete(contacts).where(eq(contacts.id, id)).returning();
    } catch (error) {
      console.error('deleteContact failed:', error);
      throw new Error('Failed to delete contact.', { cause: error });
    }
  }

  // --- Agents ---
  async getAgents() {
    try {
      return await db.select().from(agents);
    } catch (error) {
      console.error('getAgents failed:', error);
      throw new Error('Failed to load agents.', { cause: error });
    }
  }

  async saveAgent(agent: any) {
    try {
      const values: any = {
        name: agent.name,
        email: agent.email,
        pass: agent.pass,
        passHash: agent.passHash || null,
        role: agent.role,
        group: agent.group || null,
        company: agent.company || null,
        companiesPermitted: agent.companiesPermitted || null,
        lastSeen: agent.lastSeen || null,
        color: agent.color || null,
        avatar: agent.avatar || null,
        active: agent.active !== undefined ? agent.active : true,
      };

      const isUuid = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
      if (agent.id && isUuid(agent.id)) {
        values.id = agent.id;
      }

      const existing = await db.select().from(agents).where(eq(agents.email, agent.email));
      if (existing.length) {
        return await db
          .update(agents)
          .set(values)
          .where(eq(agents.id, existing[0].id))
          .returning();
      }

      return await db
        .insert(agents)
        .values(values)
        .onConflictDoUpdate({
          target: agents.email,
          set: values,
        })
        .returning();
    } catch (error) {
      console.error('saveAgent failed:', error);
      throw new Error('Failed to save agent.', { cause: error });
    }
  }

  async deleteAgent(id: string) {
    try {
      await db.update(tickets).set({ agentId: null }).where(eq(tickets.agentId, id));
      return await db.delete(agents).where(eq(agents.id, id)).returning();
    } catch (error) {
      console.error('deleteAgent failed:', error);
      throw new Error('Failed to delete agent.', { cause: error });
    }
  }

  // --- Groups ---
  async getGroups() {
    try {
      return await db.select().from(groups);
    } catch (error) {
      console.error('getGroups failed:', error);
      throw new Error('Failed to load groups.', { cause: error });
    }
  }

  async saveGroup(name: string) {
    try {
      return await db
        .insert(groups)
        .values({ name })
        .onConflictDoUpdate({
          target: groups.name,
          set: { name },
        })
        .returning();
    } catch (error) {
      console.error('saveGroup failed:', error);
      throw new Error('Failed to save group.', { cause: error });
    }
  }

  async deleteGroupByName(name: string) {
    try {
      return await db.delete(groups).where(eq(groups.name, name)).returning();
    } catch (error) {
      console.error('deleteGroupByName failed:', error);
      throw new Error('Failed to delete group.', { cause: error });
    }
  }

  // --- Categories ---
  async getCategories() {
    try {
      return await db.select().from(categories);
    } catch (error) {
      console.error('getCategories failed:', error);
      throw new Error('Failed to load categories.', { cause: error });
    }
  }

  async saveCategory(name: string) {
    try {
      return await db
        .insert(categories)
        .values({ name })
        .onConflictDoUpdate({
          target: categories.name,
          set: { name },
        })
        .returning();
    } catch (error) {
      console.error('saveCategory failed:', error);
      throw new Error('Failed to save category.', { cause: error });
    }
  }

  async deleteCategoryByName(name: string) {
    try {
      return await db.delete(categories).where(eq(categories.name, name)).returning();
    } catch (error) {
      console.error('deleteCategoryByName failed:', error);
      throw new Error('Failed to delete category.', { cause: error });
    }
  }

  // --- Categories by Company ---
  async getCategoriesByCompany() {
    try {
      return await db.select().from(categoriesByCompany);
    } catch (error) {
      console.error('getCategoriesByCompany failed:', error);
      throw new Error('Failed to load company categories.', { cause: error });
    }
  }

  async saveCompanyCategory(company: string, category: string) {
    try {
      return await db
        .insert(categoriesByCompany)
        .values({ company, category })
        .returning();
    } catch (error) {
      console.error('saveCompanyCategory failed:', error);
      throw new Error('Failed to save company category.', { cause: error });
    }
  }

  async deleteCompanyCategories(company: string) {
    try {
      return await db
        .delete(categoriesByCompany)
        .where(eq(categoriesByCompany.company, company))
        .returning();
    } catch (error) {
      console.error('deleteCompanyCategories failed:', error);
      throw new Error('Failed to delete company categories.', { cause: error });
    }
  }

  // --- Company Categories Relational many-to-many ---
  async getCompanyCategoriesRelations() {
    try {
      return await db.select().from(companyCategories);
    } catch (error) {
      console.error('getCompanyCategoriesRelations failed:', error);
      throw new Error('Failed to load company categories relations.', { cause: error });
    }
  }

  async saveCompanyCategoryRelation(companyId: string, categoryId: string) {
    try {
      return await db
        .insert(companyCategories)
        .values({ companyId, categoryId })
        .returning();
    } catch (error) {
      console.error('saveCompanyCategoryRelation failed:', error);
      throw new Error('Failed to save company category relation.', { cause: error });
    }
  }

  async deleteCompanyCategoryRelationsByCompany(companyId: string) {
    try {
      return await db
        .delete(companyCategories)
        .where(eq(companyCategories.companyId, companyId))
        .returning();
    } catch (error) {
      console.error('deleteCompanyCategoryRelationsByCompany failed:', error);
      throw new Error('Failed to delete company category relations for company.', { cause: error });
    }
  }

  // --- Tickets & Replies ---
  async getTickets() {
    try {
      return await db.select().from(tickets).orderBy(desc(tickets.id));
    } catch (error) {
      console.error('getTickets failed:', error);
      throw new Error('Failed to load tickets.', { cause: error });
    }
  }

  async getReplies() {
    try {
      return await db.select().from(replies);
    } catch (error) {
      console.error('getReplies failed:', error);
      throw new Error('Failed to load replies.', { cause: error });
    }
  }

  async saveTicket(ticket: any, contactUuid: string, agentUuid: string | null) {
    try {
      const prio = (ticket.prio || 'baixa').toLowerCase();
      const status = ticket.status || 'open';
      const isStatusResolvedOrClosed = status === 'resolved' || status === 'closed';

      let isNew = true;
      let oldPrio = null;
      let dbFirstResponseDeadline = ticket.firstResponseDeadline ? new Date(ticket.firstResponseDeadline) : null;
      let dbResolutionDeadline = ticket.resolutionDeadline ? new Date(ticket.resolutionDeadline) : null;
      let dbFirstRepliedAt = ticket.firstRepliedAt ? new Date(ticket.firstRepliedAt) : null;
      let dbSlaFirstResponseStatus = ticket.slaFirstResponseStatus || 'pending';
      let dbSlaResolutionStatus = ticket.slaResolutionStatus || 'pending';
      let dbSlaPaused = !!ticket.slaPaused;
      let dbSlaPausedAt = ticket.slaPausedAt ? new Date(ticket.slaPausedAt) : null;

      if (ticket.id && typeof ticket.id === 'number') {
        const existing = await db.select().from(tickets).where(eq(tickets.id, ticket.id));
        if (existing.length) {
          isNew = false;
          oldPrio = existing[0].prio;
          dbFirstResponseDeadline = existing[0].firstResponseDeadline;
          dbResolutionDeadline = existing[0].resolutionDeadline;
          dbFirstRepliedAt = existing[0].firstRepliedAt;
          dbSlaFirstResponseStatus = existing[0].slaFirstResponseStatus;
          dbSlaResolutionStatus = existing[0].slaResolutionStatus;
          dbSlaPaused = existing[0].slaPaused;
          dbSlaPausedAt = existing[0].slaPausedAt;
        }
      }

      // If it's a new ticket or priority changed, recalculate the deadlines
      if (isNew || oldPrio !== prio || !dbFirstResponseDeadline || !dbResolutionDeadline) {
        // Fetch contact to find the company
        const contactList = await db.select().from(contacts).where(eq(contacts.id, contactUuid));
        const contactObj = contactList[0];
        const companyName = contactObj ? contactObj.company : null;
        let companyId: string | null = null;
        if (companyName) {
          const companyList = await db.select().from(companies).where(eq(companies.name, companyName));
          if (companyList[0]) {
            companyId = companyList[0].id;
          }
        }

        // Fetch SLA rules
        const slasList = await db.select().from(slas).where(eq(slas.active, true));

        // Match rule
        let matchedSla = slasList.find(s => s.companyId === companyId && s.prio === prio);
        if (!matchedSla) {
          matchedSla = slasList.find(s => !s.companyId && s.prio === prio);
        }

        const createdAt = ticket.created ? new Date(ticket.created) : (ticket.createdAt || new Date());

        if (matchedSla) {
          const frTime = matchedSla.firstResponseTime || 0;
          const resTime = matchedSla.resolutionTime || 0;
          dbFirstResponseDeadline = frTime > 0 ? new Date(createdAt.getTime() + frTime * 60 * 1000) : null;
          dbResolutionDeadline = resTime > 0 ? new Date(createdAt.getTime() + resTime * 60 * 1000) : null;
        } else {
          // Fallback default SLA
          const fallbackMap: Record<string, { fr: number, res: number }> = {
            baixa: { fr: 480, res: 2880 },
            media: { fr: 240, res: 1440 },
            alta: { fr: 120, res: 480 },
            urgente: { fr: 30, res: 120 }
          };
          const times = fallbackMap[prio] || fallbackMap['baixa'];
          dbFirstResponseDeadline = new Date(createdAt.getTime() + times.fr * 60 * 1000);
          dbResolutionDeadline = new Date(createdAt.getTime() + times.res * 60 * 1000);
        }
      }

      // Update resolution status if resolved/closed
      if (isStatusResolvedOrClosed) {
        const resolvedAt = ticket.resolved ? new Date(ticket.resolved) : (ticket.closed ? new Date(ticket.closed) : new Date());
        if (dbResolutionDeadline) {
          dbSlaResolutionStatus = resolvedAt <= dbResolutionDeadline ? 'completed' : 'violated';
        } else {
          dbSlaResolutionStatus = 'completed';
        }
      } else {
        dbSlaResolutionStatus = 'pending';
      }

      const values = {
        contactId: contactUuid,
        title: ticket.title,
        cat: ticket.cat || null,
        prio: prio,
        desc: ticket.desc || null,
        attachmentName: ticket.attachment?.name || null,
        attachmentSize: ticket.attachment?.size || null,
        attachmentData: ticket.attachment?.data || null,
        status: status,
        agentId: agentUuid,
        group: ticket.group || null,
        origin: ticket.origin || 'Portal',
        closed: ticket.closed ? new Date(ticket.closed) : null,
        resolved: ticket.resolved ? new Date(ticket.resolved) : null,
        firstResponseDeadline: dbFirstResponseDeadline,
        resolutionDeadline: dbResolutionDeadline,
        firstRepliedAt: dbFirstRepliedAt,
        slaFirstResponseStatus: dbSlaFirstResponseStatus,
        slaResolutionStatus: dbSlaResolutionStatus,
        slaPaused: dbSlaPaused,
        slaPausedAt: dbSlaPausedAt,
        slaFirstResponseAlertSent: !!ticket.slaFirstResponseAlertSent,
        slaResolutionAlertSent: !!ticket.slaResolutionAlertSent,
        createdAt: ticket.created ? new Date(ticket.created) : new Date(),
        updatedAt: ticket.updated ? new Date(ticket.updated) : new Date(),
      };

      if (ticket.id && typeof ticket.id === 'number') {
        const existing = await db.select().from(tickets).where(eq(tickets.id, ticket.id));
        if (existing.length) {
          return await db
            .update(tickets)
            .set(values)
            .where(eq(tickets.id, ticket.id))
            .returning();
        }
      }

      return await db.insert(tickets).values(values).returning();
    } catch (error) {
      console.error('saveTicket failed:', error);
      throw new Error('Failed to save ticket.', { cause: error });
    }
  }

  async deleteTicket(id: number) {
    try {
      return await db.delete(tickets).where(eq(tickets.id, id)).returning();
    } catch (error) {
      console.error('deleteTicket failed:', error);
      throw new Error('Failed to delete ticket.', { cause: error });
    }
  }

  async saveReply(reply: any, ticketId: number) {
    try {
      const insertedReply = await db
        .insert(replies)
        .values({
          ticketId,
          author: reply.author,
          role: reply.role,
          text: reply.text,
          date: reply.date ? new Date(reply.date) : new Date(),
        })
        .returning();

      if (reply.role === 'agent') {
        const ticketList = await db.select().from(tickets).where(eq(tickets.id, ticketId));
        const ticketObj = ticketList[0];
        if (ticketObj && !ticketObj.firstRepliedAt) {
          const repliedAt = reply.date ? new Date(reply.date) : new Date();
          let responseStatus = 'completed';
          if (ticketObj.firstResponseDeadline && repliedAt > ticketObj.firstResponseDeadline) {
            responseStatus = 'violated';
          }
          await db.update(tickets).set({
            firstRepliedAt: repliedAt,
            slaFirstResponseStatus: responseStatus,
            updatedAt: new Date(),
          }).where(eq(tickets.id, ticketId));
        }
      }

      return insertedReply;
    } catch (error) {
      console.error('saveReply failed:', error);
      throw new Error('Failed to save ticket reply.', { cause: error });
    }
  }

  // --- Brand & Settings ---
  async getBrand() {
    try {
      const results = await db.select().from(brand);
      return results[0] || null;
    } catch (error) {
      console.error('getBrand failed:', error);
      throw new Error('Failed to load brand configuration.', { cause: error });
    }
  }

  async saveBrand(data: any) {
    try {
      const values = {
        name: data.name || null,
        initials: data.initials || null,
        color: data.color || null,
        phone: data.phone || null,
        image: data.image || null,
        portalName: data.portalName || null,
        portalInitials: data.portalInitials || null,
        portalColor: data.portalColor || null,
        portalImage: data.portalImage || null,
        loginName: data.loginName || null,
      };

      const existing = await db.select().from(brand);
      if (existing.length) {
        return await db
          .update(brand)
          .set(values)
          .where(eq(brand.id, existing[0].id))
          .returning();
      }

      return await db.insert(brand).values(values).returning();
    } catch (error) {
      console.error('saveBrand failed:', error);
      throw new Error('Failed to save brand settings.', { cause: error });
    }
  }

  async getTicketFields() {
    try {
      return await db.select().from(ticketFields);
    } catch (error) {
      console.error('getTicketFields failed:', error);
      throw new Error('Failed to load custom ticket fields.', { cause: error });
    }
  }

  async saveTicketField(field: any) {
    try {
      const values = {
        fieldId: field.id,
        label: field.label,
        labelClient: field.labelClient || null,
        type: field.type,
        default: field.default !== false,
        visible: field.visible !== false,
        agentReq: !!field.agentReq,
        agentClose: !!field.agentClose,
        clientSee: field.clientSee !== false,
        clientEdit: field.clientEdit !== false,
        clientReq: !!field.clientReq,
        options: field.options ? JSON.stringify(field.options) : null,
      };

      const existing = await db
        .select()
        .from(ticketFields)
        .where(eq(ticketFields.fieldId, field.id));
      if (existing.length) {
        return await db
          .update(ticketFields)
          .set(values)
          .where(eq(ticketFields.fieldId, field.id))
          .returning();
      }

      return await db.insert(ticketFields).values(values).returning();
    } catch (error) {
      console.error('saveTicketField failed:', error);
      throw new Error('Failed to save ticket field.', { cause: error });
    }
  }

  async updateTicketFieldsOrder(fields: any[]) {
    try {
      // Drizzle update schemas order (since they are ordered, we can rewrite order, or just re-insert)
      // Drizzle kit is perfect
      for (const field of fields) {
        await this.saveTicketField(field);
      }
    } catch (error) {
      console.error('updateTicketFieldsOrder failed:', error);
      throw new Error('Failed to update ticket fields order.', { cause: error });
    }
  }

  async getNotifSettings() {
    try {
      const results = await db.select().from(notifSettings);
      const settings = results[0] || null;
      if (settings && settings.adminEmail === 'ticketsuporte@tmax.com.br') {
        settings.adminEmail = 'ticket.consultoria@tmax.com.br';
        await db
          .update(notifSettings)
          .set({ adminEmail: 'ticket.consultoria@tmax.com.br' })
          .where(eq(notifSettings.id, settings.id));
      }
      return settings;
    } catch (error) {
      console.error('getNotifSettings failed:', error);
      throw new Error('Failed to load notification settings.', { cause: error });
    }
  }

  async saveNotifSettings(data: any) {
    try {
      const values = {
        evtCreated: data.evtCreated !== false,
        evtReply: data.evtReply !== false,
        evtClosed: data.evtClosed !== false,
        adminEmail: data.adminEmail || null,
        tplCreatedSubject: data.tplCreatedSubject || null,
        tplCreatedBody: data.tplCreatedBody || null,
        tplReplySubject: data.tplReplySubject || null,
        tplReplyBody: data.tplReplyBody || null,
        tplResolvedSubject: data.tplResolvedSubject || null,
        tplResolvedBody: data.tplResolvedBody || null,
      };

      const existing = await db.select().from(notifSettings);
      if (existing.length) {
        return await db
          .update(notifSettings)
          .set(values)
          .where(eq(notifSettings.id, existing[0].id))
          .returning();
      }

      return await db.insert(notifSettings).values(values).returning();
    } catch (error) {
      console.error('saveNotifSettings failed:', error);
      throw new Error('Failed to save notification settings.', { cause: error });
    }
  }

  // --- Ticket Attachments ---
  async getAttachments() {
    try {
      return await db.select().from(ticketAttachments);
    } catch (error) {
      console.error('getAttachments failed:', error);
      throw new Error('Failed to load attachments.', { cause: error });
    }
  }

  async getAttachmentsByTicketId(ticketId: number) {
    try {
      return await db
        .select()
        .from(ticketAttachments)
        .where(eq(ticketAttachments.ticketId, ticketId));
    } catch (error) {
      console.error('getAttachmentsByTicketId failed:', error);
      throw new Error('Failed to load attachments for ticket.', { cause: error });
    }
  }

  async saveAttachment(data: any) {
    try {
      const values = {
        ticketId: data.ticketId,
        nomeOriginal: data.nomeOriginal,
        nomeArquivo: data.nomeArquivo,
        extensao: data.extensao,
        mimeType: data.mimeType,
        tamanho: data.tamanho,
        caminhoArquivo: data.caminhoArquivo,
        usuarioUpload: data.usuarioUpload || 'Portal',
        dataUpload: data.dataUpload ? new Date(data.dataUpload) : new Date(),
      };
      return await db.insert(ticketAttachments).values(values).returning();
    } catch (error) {
      console.error('saveAttachment failed:', error);
      throw new Error('Failed to save attachment.', { cause: error });
    }
  }

  async deleteAttachment(id: number) {
    try {
      return await db
        .delete(ticketAttachments)
        .where(eq(ticketAttachments.id, id))
        .returning();
    } catch (error) {
      console.error('deleteAttachment failed:', error);
      throw new Error('Failed to delete attachment.', { cause: error });
    }
  }

  // --- SLAs ---
  async getSlas() {
    try {
      return await db.select().from(slas);
    } catch (error) {
      console.error('getSlas failed:', error);
      throw new Error('Failed to load SLAs.', { cause: error });
    }
  }

  async saveSla(data: any) {
    try {
      const values: any = {
        companyId: data.companyId || null,
        prio: data.prio,
        firstResponseTime: data.firstResponseTime,
        resolutionTime: data.resolutionTime,
        active: data.active !== false,
        updatedAt: new Date(),
      };

      if (data.id) {
        return await db
          .update(slas)
          .set(values)
          .where(eq(slas.id, data.id))
          .returning();
      }

      return await db.insert(slas).values(values).returning();
    } catch (error) {
      console.error('saveSla failed:', error);
      throw new Error('Failed to save SLA configuration.', { cause: error });
    }
  }

  async deleteSla(id: string) {
    try {
      return await db.delete(slas).where(eq(slas.id, id)).returning();
    } catch (error) {
      console.error('deleteSla failed:', error);
      throw new Error('Failed to delete SLA configuration.', { cause: error });
    }
  }
}
