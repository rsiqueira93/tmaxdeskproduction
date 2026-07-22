import { DbRepository } from '../repositories/db.repository.ts';
import { emailService } from './email.service.ts';
import { userService } from './user.service.ts';
import { companyService } from './company.service.ts';
import { categoryService } from './category.service.ts';
import { ticketService } from './ticket.service.ts';
import { dashboardService } from './dashboard.service.ts';
import { statisticsService } from './statistics.service.ts';

const repo = new DbRepository();

function isUserPermittedForCompany(email: string, companyName: string, allAgents: any[]): boolean {
  if (!email) return true;
  const lowerEmail = email.toLowerCase().trim();
  
  if (lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br') {
    return companyName.toLowerCase().trim() === 'filtros brasil';
  }
  
  const agent = allAgents.find(a => a.email.toLowerCase() === lowerEmail);
  if (!agent) return true;
  
  if (agent.role === 'admin') return true;
  
  if (agent.companiesPermitted && agent.companiesPermitted.trim().length > 0) {
    const permitted = agent.companiesPermitted.split(',').map((c: string) => c.trim().toLowerCase());
    return permitted.includes(companyName.toLowerCase().trim());
  }
  
  return true;
}

export class DbService {
  async getFullDb() {
    try {
      const contactsList = await userService.getContacts();
      const agentsList = await userService.getAgents();
      const groupsList = await categoryService.getGroups();
      const categoriesList = await categoryService.getCategories();
      const catCompList = await companyService.getLegacyCategoriesByCompany();
      const companyCategoriesRelations = await companyService.getCompanyCategoryRelations();
      const ticketsList = await ticketService.getTickets();
      const repliesList = await ticketService.getReplies();
      const attachmentsList = await ticketService.getAttachments();
      const brandSettings = await dashboardService.getBrandConfig();
      const customFields = await categoryService.getTicketFields();
      const notificationSettings = await dashboardService.getNotificationSettings();
      const companiesList = await companyService.getCompanies();
      const slasList = await repo.getSlas();

      // Format for the frontend
      const formattedContacts = contactsList.map((c) => ({
        id: c.id,
        name: c.name,
        title: c.title || '',
        company: c.company || '',
        email: c.email,
        phone: c.phone || '',
        pass: c.pass,
        color: c.color || '#3b82f6',
        avatar: c.avatar || '',
      }));

      const formattedAgents = agentsList.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        pass: a.pass,
        role: a.role,
        group: a.group || '',
        company: a.company || '',
        companiesPermitted: a.companiesPermitted || '',
        lastSeen: a.lastSeen || '',
        color: a.color || '#10b981',
        avatar: a.avatar || '',
        active: a.active,
      }));

      const formattedGroups = groupsList.map((g) => g.name);
      const formattedCategories = categoriesList.map((c) => c.name);

      // Re-map categories by company using the relational table, fallback to legacy
      const categoriesByCompanyMap: Record<string, string[]> = {};
      
      if (companyCategoriesRelations && companyCategoriesRelations.length > 0) {
        companyCategoriesRelations.forEach((cc) => {
          const companyObj = companiesList.find((c) => c.id === cc.companyId);
          const categoryObj = categoriesList.find((c) => c.id === cc.categoryId);
          if (companyObj && categoryObj) {
            if (!categoriesByCompanyMap[companyObj.name]) {
              categoriesByCompanyMap[companyObj.name] = [];
            }
            if (!categoriesByCompanyMap[companyObj.name].includes(categoryObj.name)) {
              categoriesByCompanyMap[companyObj.name].push(categoryObj.name);
            }
          }
        });
      }

      // If map is empty, fallback to legacy table
      if (Object.keys(categoriesByCompanyMap).length === 0 && catCompList.length > 0) {
        catCompList.forEach((cc) => {
          if (!categoriesByCompanyMap[cc.company]) {
            categoriesByCompanyMap[cc.company] = [];
          }
          if (!categoriesByCompanyMap[cc.company].includes(cc.category)) {
            categoriesByCompanyMap[cc.company].push(cc.category);
          }
        });
      }

      // Format tickets
      const formattedTickets = ticketsList.map((t) => {
        const contactObj = contactsList.find((c) => c.id === t.contactId);
        const agentObj = agentsList.find((a) => a.id === t.agentId);

        const ticketReplies = repliesList
          .filter((r) => r.ticketId === t.id)
          .map((r) => ({
            author: r.author,
            role: r.role,
            text: r.text,
            date: r.date.toISOString(),
          }))
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const ticketAttachmentsList = attachmentsList
          .filter((att) => att.ticketId === t.id)
          .map((att) => ({
            id: att.id,
            nomeOriginal: att.nomeOriginal,
            nomeArquivo: att.nomeArquivo,
            extensao: att.extensao,
            mimeType: att.mimeType,
            tamanho: att.tamanho,
            caminhoArquivo: att.caminhoArquivo,
            dataUpload: att.dataUpload.toISOString(),
            usuarioUpload: att.usuarioUpload,
          }));

        return {
          id: t.id,
          contactId: t.contactId,
          contactName: contactObj ? contactObj.name : 'Desconhecido',
          contactEmail: contactObj ? contactObj.email : '',
          title: t.title,
          cat: t.cat || 'Outros',
          prio: t.prio,
          desc: t.desc || '',
          attachment: t.attachmentName
            ? {
                name: t.attachmentName,
                size: t.attachmentSize || '0KB',
                data: t.attachmentData || '',
              }
            : null,
          status: t.status,
          agent: t.agentId || '',
          agentName: agentObj ? agentObj.name : '',
          group: t.group || '',
          origin: t.origin,
          created: t.createdAt.toISOString(),
          closed: t.closed ? t.closed.toISOString() : null,
          resolved: t.resolved ? t.resolved.toISOString() : null,
          firstResponseDeadline: t.firstResponseDeadline ? t.firstResponseDeadline.toISOString() : null,
          resolutionDeadline: t.resolutionDeadline ? t.resolutionDeadline.toISOString() : null,
          firstRepliedAt: t.firstRepliedAt ? t.firstRepliedAt.toISOString() : null,
          slaFirstResponseStatus: t.slaFirstResponseStatus,
          slaResolutionStatus: t.slaResolutionStatus,
          slaPaused: t.slaPaused,
          slaPausedAt: t.slaPausedAt ? t.slaPausedAt.toISOString() : null,
          slaFirstResponseAlertSent: t.slaFirstResponseAlertSent,
          slaResolutionAlertSent: t.slaResolutionAlertSent,
          updated: t.updatedAt.toISOString(),
          replies: ticketReplies,
          attachments: ticketAttachmentsList,
        };
      });

      // Map ticket fields
      const formattedFields = customFields.map((f) => ({
        id: f.fieldId,
        label: f.label,
        labelClient: f.labelClient || '',
        type: f.type,
        default: f.default,
        visible: f.visible,
        agentReq: f.agentReq,
        agentClose: f.agentClose,
        clientSee: f.clientSee,
        clientEdit: f.clientEdit,
        clientReq: f.clientReq,
        options: f.options ? JSON.parse(f.options) : [],
      }));

      // Sort fields to respect order of schema if needed
      // (Drizzle naturally maintains order or we can sort them)

      // Fallback defaults if tables are unseeded (just in case)
      return {
        contacts: formattedContacts,
        agents: formattedAgents,
        groups: formattedGroups.length ? formattedGroups : ['TI', 'TOTVS', 'Suporte'],
        categories: customFields.find((f) => f.fieldId === 'tipo')?.options
          ? JSON.parse(customFields.find((f) => f.fieldId === 'tipo')?.options || '[]')
          : ['Hardware', 'Software', 'Rede / Internet', 'Impressora', 'Totvs / ERP', 'Acesso / Senha', 'Outros'],
        categoriesByCompany: categoriesByCompanyMap,
        tickets: formattedTickets,
        nextId: ticketsList.length ? Math.max(...ticketsList.map((t) => t.id)) + 1 : 1,
        brand: brandSettings
          ? {
              name: brandSettings.name || 'Tmax Ticket - Portal',
              initials: brandSettings.initials || 'T',
              color: brandSettings.color || '#f97316',
              phone: brandSettings.phone || '(11) 4034-2059',
              image: (brandSettings.image && brandSettings.image.startsWith('data:image/')) ? brandSettings.image : 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
              portalName: brandSettings.portalName || 'HelpDesk - Tmax Tecnologia',
              portalInitials: brandSettings.portalInitials || 'T',
              portalColor: brandSettings.portalColor || '#f97316',
              portalImage: (brandSettings.portalImage && brandSettings.portalImage.startsWith('data:image/')) ? brandSettings.portalImage : 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
              loginName: brandSettings.loginName || 'HelpDesk - Tmax Tecnologia',
            }
          : {
              name: 'Tmax Ticket - Portal',
              initials: 'T',
              color: '#f97316',
              phone: '(11) 4034-2059',
              image: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
              portalName: 'HelpDesk - Tmax Tecnologia',
              portalInitials: 'T',
              portalColor: '#f97316',
              portalImage: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
              loginName: 'HelpDesk - Tmax Tecnologia',
            },
        ticketFields: formattedFields,
        companies: companiesList.map((c) => ({ id: c.id, name: c.name })),
        slas: slasList.map((s) => ({
          id: s.id,
          companyId: s.companyId,
          prio: s.prio,
          firstResponseTime: s.firstResponseTime,
          resolutionTime: s.resolutionTime,
          active: s.active,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
        })),
      };
    } catch (error) {
      console.error('getFullDb failed:', error);
      throw new Error('Failed to synchronize backend database.', { cause: error });
    }
  }

  async syncFullDb(data: any, requestUserEmail?: string) {
    try {
      const dbAgents = await repo.getAgents();

      // 0.5 Sync SLAs
      if (data.slas && Array.isArray(data.slas)) {
        const dbSlas = await repo.getSlas();
        const incomingSlaIds = new Set(data.slas.map((s: any) => s.id).filter(id => id && id.length > 10));

        // Delete SLAs that are no longer present
        for (const dbSla of dbSlas) {
          if (!incomingSlaIds.has(dbSla.id)) {
            await repo.deleteSla(dbSla.id);
          }
        }

        // Save incoming SLAs
        for (const s of data.slas) {
          await repo.saveSla({
            id: s.id && s.id.length > 10 ? s.id : undefined,
            companyId: s.companyId || null,
            prio: s.prio,
            firstResponseTime: parseInt(s.firstResponseTime) || 0,
            resolutionTime: parseInt(s.resolutionTime) || 0,
            active: s.active !== false,
          });
        }
      }

      // 1. Sync Groups
      if (data.groups && Array.isArray(data.groups)) {
        for (const gName of data.groups) {
          if (typeof gName === 'string') {
            await repo.saveGroup(gName);
          }
        }
      }

      // 1.5 Sync Companies
      if (data.companies && Array.isArray(data.companies)) {
        const dbCompanies = await repo.getCompanies();
        const incomingNames = new Set(data.companies.map((c: any) => c.name).filter(Boolean));
        
        // Delete companies from DB that are NOT in incoming list
        for (const dbComp of dbCompanies) {
          if (!incomingNames.has(dbComp.name)) {
            if (!requestUserEmail || isUserPermittedForCompany(requestUserEmail, dbComp.name, dbAgents)) {
              await repo.deleteCompany(dbComp.id);
            }
          }
        }
        
        // Save/insert incoming companies
        for (const comp of data.companies) {
          if (comp && comp.name) {
            await repo.saveCompany(comp.name);
          }
        }
      }

      // 1.8 Sync Categories Table
      if (data.categories && Array.isArray(data.categories)) {
        const dbCategories = await repo.getCategories();
        const incomingCatNames = new Set(data.categories.map((c: any) => typeof c === 'string' ? c : c.name).filter(Boolean));

        // Delete categories from DB that are NOT in incoming list
        for (const dbCat of dbCategories) {
          if (!incomingCatNames.has(dbCat.name)) {
            await repo.deleteCategoryByName(dbCat.name);
          }
        }

        // Save/insert incoming categories
        for (const catName of data.categories) {
          const name = typeof catName === 'string' ? catName : catName.name;
          if (name) {
            await repo.saveCategory(name);
          }
        }
      }

      // 2. Sync Categories by Company
      if (data.categoriesByCompany && typeof data.categoriesByCompany === 'object') {
        const dbCompanies = await repo.getCompanies();
        const dbCategories = await repo.getCategories();

        for (const companyName of Object.keys(data.categoriesByCompany)) {
          const cats = data.categoriesByCompany[companyName];
          if (Array.isArray(cats)) {
            // A. Update legacy categoriesByCompany table
            await repo.deleteCompanyCategories(companyName);
            for (const cat of cats) {
              await repo.saveCompanyCategory(companyName, cat);
            }

            // B. Update new relational company_categories table
            const companyObj = dbCompanies.find((c) => c.name.toLowerCase() === companyName.toLowerCase());
            if (companyObj) {
              await repo.deleteCompanyCategoryRelationsByCompany(companyObj.id);
              for (const catName of cats) {
                const categoryObj = dbCategories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
                if (categoryObj) {
                  await repo.saveCompanyCategoryRelation(companyObj.id, categoryObj.id);
                }
              }
            }
          }
        }
      }

      // 3. Sync Contacts
      const contactIdMap: Record<string, string> = {}; // map client-side IDs to backend UUIDs
      if (data.contacts && Array.isArray(data.contacts)) {
        const dbContacts = await repo.getContacts();
        const incomingEmails = new Set(data.contacts.map((c: any) => c.email.toLowerCase()));
        
        // Delete contacts from database if they are not in the incoming contacts list
        for (const dbContact of dbContacts) {
          if (!incomingEmails.has(dbContact.email.toLowerCase())) {
            if (!requestUserEmail || isUserPermittedForCompany(requestUserEmail, dbContact.company || '', dbAgents)) {
              await repo.deleteContact(dbContact.id);
            }
          }
        }

        for (const c of data.contacts) {
          const result = await repo.saveContact(c);
          if (result && result[0]) {
            contactIdMap[c.id] = result[0].id;
          }
        }
      }

      // 4. Sync Agents
      const agentIdMap: Record<string, string> = {};
      if (data.agents && Array.isArray(data.agents)) {
        const incomingIds = data.agents.map((a: any) => a.id);
        
        const isRequestorAdmin = requestUserEmail ? dbAgents.some(a => a.email.toLowerCase() === requestUserEmail.toLowerCase() && a.role === 'admin') : true;
        if (isRequestorAdmin) {
          for (const dbA of dbAgents) {
            if (!incomingIds.includes(dbA.id)) {
              await repo.deleteAgent(dbA.id);
            }
          }
        }

        for (const a of data.agents) {
          const result = await repo.saveAgent(a);
          if (result && result[0]) {
            agentIdMap[a.id] = result[0].id;
          }
        }
      }

      // 5. Sync Brand
      if (data.brand) {
        await repo.saveBrand(data.brand);
      }

      // 6. Sync Ticket Fields
      if (data.ticketFields && Array.isArray(data.ticketFields)) {
        await repo.updateTicketFieldsOrder(data.ticketFields);
      }

      // 7. Sync Tickets & Replies
      if (data.tickets && Array.isArray(data.tickets)) {
        // Load settings and data for notifications beforehand
        const settings = await repo.getNotifSettings();
        const adminEmail = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';
        
        const dbTickets = await repo.getTickets();
        const dbTicketsMap = new Map(dbTickets.map(dt => [dt.id, dt]));
        
        const dbContacts = await repo.getContacts();
        const dbContactsMap = new Map(dbContacts.map(dc => [dc.id, dc]));

        for (const t of data.tickets) {
          // Find the correct DB UUIDs
          const contactUuid = contactIdMap[t.contactId] || t.contactId;
          const agentUuid = t.agent ? (agentIdMap[t.agent] || t.agent) : null;

          // Only sync if we have a valid contact UUID
          if (contactUuid && contactUuid.length > 10) {
            const existingDbTicket = dbTicketsMap.get(t.id);
            const isNewTicket = !existingDbTicket;
            
            const isStatusResolvedOrClosed = t.status === 'resolved' || t.status === 'closed';
            const wasPreviouslyResolvedOrClosed = existingDbTicket && (existingDbTicket.status === 'resolved' || existingDbTicket.status === 'closed');
            const isNewlyResolvedOrClosed = !wasPreviouslyResolvedOrClosed && isStatusResolvedOrClosed;
            const wasAgentChanged = existingDbTicket ? (existingDbTicket.agentId !== agentUuid) : (agentUuid !== null);

            const isStatusProgress = t.status === 'progress';
            const wasPreviouslyProgress = existingDbTicket && existingDbTicket.status === 'progress';
            const isNewlyProgress = !wasPreviouslyProgress && isStatusProgress;

            const ticketResult = await repo.saveTicket(t, contactUuid, agentUuid);
            
            if (ticketResult && ticketResult[0]) {
              const savedTicketId = ticketResult[0].id;

              // 0. Trigger Agent Assignment notification
              if (agentUuid && wasAgentChanged) {
                const dbAgents = await repo.getAgents();
                const agentObj = dbAgents.find(da => da.id === agentUuid);
                if (agentObj && agentObj.email) {
                  const subject = `[Tmax Desk] Chamado #${t.id} atribuído a você`;
                  const body = `Olá ${agentObj.name || 'Técnico'},\n\nO chamado #${t.id} - "${t.title || ''}" foi atribuído a você.\n\nStatus: ${t.status || 'aberto'}\nPrioridade: ${t.prio || 'baixa'}\nDescrição:\n${t.desc || 'Sem descrição'}\n\nPor favor, acesse o painel para atendê-lo.\n\nAtenciosamente,\nTmax Desk`;
                  emailService.sendNotificationEmail(
                    agentObj.email,
                    subject,
                    body,
                    {
                      id: t.id,
                      title: t.title || '',
                      cat: t.cat || '',
                      status: t.status || '',
                      statusLabel: 'Atribuído',
                      created: t.created || new Date().toISOString(),
                      desc: t.desc || '',
                    },
                    adminEmail
                  ).catch(err => console.error('Error sending agent assignment email in sync:', err));
                }
              }
              
              // 1. Trigger New Ticket notification
              if (isNewTicket && settings?.evtCreated !== false) {
                const contactObj = dbContactsMap.get(contactUuid);
                if (contactObj && contactObj.email) {
                  const rawSubject = settings?.tplCreatedSubject || 'Chamado #{ticket} recebido com sucesso!';
                  const rawBody = settings?.tplCreatedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico';
                  const ticketDate = t.created ? new Date(t.created) : new Date();

                  const vars = {
                    nome: contactObj.name,
                    ticket: t.id.toString(),
                    data: ticketDate.toLocaleDateString('pt-BR'),
                    hora: ticketDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    assunto: t.title,
                    resposta: '',
                  };

                  const parsedSubject = emailService.replaceVariables(rawSubject, vars);
                  const parsedBody = emailService.replaceVariables(rawBody, vars);

                  emailService.sendNotificationEmail(
                    contactObj.email,
                    parsedSubject,
                    parsedBody,
                    {
                      id: t.id,
                      title: t.title,
                      cat: t.cat,
                      status: t.status,
                      statusLabel: 'Aberto',
                      created: ticketDate.toISOString(),
                      desc: t.desc || '',
                    },
                    adminEmail
                  ).catch(err => console.error('Error sending creation email in sync:', err));
                }
              }

              // 1.8 Trigger Progress/In-Service notification
              if (isNewlyProgress) {
                const contactObj = dbContactsMap.get(contactUuid);
                if (contactObj && contactObj.email) {
                  const subjectTemplate = 'Seu chamado #{ticket} está em atendimento';
                  const bodyTemplate = 'Olá {nome},\n\nInformamos que seu chamado #{ticket} foi assumido por nossa equipe e agora está em atendimento.\n\nNossa equipe já iniciou a análise e em breve você receberá novas atualizações.\n\nAtenciosamente,\n\nSuporte Técnico';
                  const progressDate = new Date();

                  const vars = {
                    nome: contactObj.name,
                    ticket: t.id.toString(),
                    data: progressDate.toLocaleDateString('pt-BR'),
                    hora: progressDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    assunto: t.title,
                    resposta: '',
                  };

                  const parsedSubject = emailService.replaceVariables(subjectTemplate, vars);
                  const parsedBody = emailService.replaceVariables(bodyTemplate, vars);

                  emailService.sendNotificationEmail(
                    contactObj.email,
                    parsedSubject,
                    parsedBody,
                    {
                      id: t.id,
                      title: t.title,
                      cat: t.cat,
                      status: t.status,
                      statusLabel: 'Em atendimento',
                      created: t.created || progressDate.toISOString(),
                      desc: t.desc || '',
                    },
                    adminEmail
                  ).catch(err => console.error('Error sending progress email in sync:', err));
                }
              }

              // 2. Trigger Resolved/Closed notification
              if (isNewlyResolvedOrClosed && settings?.evtClosed !== false) {
                const contactObj = dbContactsMap.get(contactUuid);
                if (contactObj && contactObj.email) {
                  const rawSubject = settings?.tplResolvedSubject || 'Chamado #{ticket} resolvido!';
                  const rawBody = settings?.tplResolvedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi resolvido com sucesso! ✅\n\nFicamos à disposição para qualquer dúvida.\n\nPrecisando, é só nos chamar!\n\nAtenciosamente,\n\nSuporte Técnico';
                  const resolveDate = new Date();

                  const vars = {
                    nome: contactObj.name,
                    ticket: t.id.toString(),
                    data: resolveDate.toLocaleDateString('pt-BR'),
                    hora: resolveDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    assunto: t.title,
                    resposta: '',
                  };

                  const parsedSubject = emailService.replaceVariables(rawSubject, vars);
                  const parsedBody = emailService.replaceVariables(rawBody, vars);

                  emailService.sendNotificationEmail(
                    contactObj.email,
                    parsedSubject,
                    parsedBody,
                    {
                      id: t.id,
                      title: t.title,
                      cat: t.cat,
                      status: t.status,
                      statusLabel: t.status === 'resolved' ? 'Resolvido' : 'Encerrado',
                      created: t.created,
                      desc: t.desc || '',
                    },
                    adminEmail
                  ).catch(err => console.error('Error sending resolved email in sync:', err));
                }
              }

              // 3. Process replies and trigger reply notifications
              if (t.replies && Array.isArray(t.replies)) {
                for (const r of t.replies) {
                  // To prevent duplicating comments, check if this reply text is already logged on this ticket
                  const dbReplies = await repo.getReplies();
                  const alreadyExists = dbReplies.some(
                    (dr) => dr.ticketId === savedTicketId && dr.text === r.text && dr.author === r.author
                  );
                  if (!alreadyExists) {
                    await repo.saveReply(r, savedTicketId);

                    // If it is a new agent reply, notify the user
                    if (r.role === 'agent' && settings?.evtReply !== false) {
                      const contactObj = dbContactsMap.get(contactUuid);
                      if (contactObj && contactObj.email) {
                        const rawSubject = settings?.tplReplySubject || 'Nova resposta no chamado #{ticket}';
                        const rawBody = settings?.tplReplyBody || 'Olá {nome},\n\nVocê recebeu uma nova resposta no seu chamado #{ticket}.\n\n💬 Resposta do suporte:\n\n{resposta}\n\nPara visualizar ou responder, acesse o portal.\n\nAtenciosamente,\n\nSuporte Técnico';
                        const replyDate = r.date ? new Date(r.date) : new Date();

                        const vars = {
                          nome: contactObj.name,
                          ticket: t.id.toString(),
                          data: replyDate.toLocaleDateString('pt-BR'),
                          hora: replyDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                          assunto: t.title,
                          resposta: r.text,
                        };

                        const parsedSubject = emailService.replaceVariables(rawSubject, vars);
                        const parsedBody = emailService.replaceVariables(rawBody, vars);

                        emailService.sendNotificationEmail(
                          contactObj.email,
                          parsedSubject,
                          parsedBody,
                          {
                            id: t.id,
                            title: t.title,
                            cat: t.cat,
                            status: t.status,
                            statusLabel: 'Respondido',
                            created: t.created,
                            desc: t.desc || '',
                          },
                          adminEmail
                        ).catch(err => console.error('Error sending reply email in sync:', err));
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }

      return { status: 'success' };
    } catch (error) {
      console.error('syncFullDb failed:', error);
      throw new Error('Failed to save complete database update.', { cause: error });
    }
  }

  // --- Seeding Database with defaults if empty ---
  async seedIfNeeded() {
    try {
      const existingAgents = await repo.getAgents();
      if (existingAgents.length > 0) {
        console.log('Database already seeded. Skipping initial seed.');
        return;
      }

      console.log('Database is empty. Initiating Enterprise Seeding...');

      // 1. Seed Groups
      const initialGroups = ['TMAX', 'MASTERSAE'];
      for (const g of initialGroups) {
        await repo.saveGroup(g);
      }

      // 2. Seed Categories
      const initialCategories = [
        'Problemas com ToTvs / Ticket',
        'Criação de usuário/TOTVS',
        'Power BI/Problema',
        'Instalação de Aplicativo/Software',
        'Solicitação de Compra/Periféricos/Computador',
        'Problema com a Internet',
        'E-mails/Problema',
        'Liberação de acesso/pasta',
        'Manutenção de Maquina/Configuração',
        'Impressoras e Scanners',
        'Computador Lento/Travando',
        'Problema com a VPN',
        'Telefonia e Ramais',
        'Problema com Site',
        'teste teste',
      ];
      for (const c of initialCategories) {
        await repo.saveCategory(c);
      }

      // 3. Seed Company Categories
      const compCats: Record<string, string[]> = {
        'Filtros Brasil': [
          'Problemas com ToTvs / Ticket',
          'Criacao de usuario/TOTVS',
          'Power BI/Problema',
          'Instalacao de Aplicativo/Software',
          'Solicitacao de Compra/Perifericos/Computador',
          'Problema com a Internet',
          'E-mails/Problema',
          'Liberacao de acesso/pasta',
          'Manutencao de Maquina/Configuracao',
          'Impressoras e Scanners',
          'Computador Lento/Travando',
          'Problema com a VPN',
          'Telefonia e Ramais',
          'Problema com Site',
        ],
        '1º Tabelião': [
          'Instalação de Aplicativo / Software',
          'Instalação de Impressora',
          'Problema com site',
          'Problema com a internet',
        ],
        Saeki: [
          'Instalação de Aplicativo/Sotware',
          'Problema com Certificado Digital',
          'Problema com site',
          'Problema com o computador',
        ],
        Cosbrasil: [
          'Instalação de Impressora',
          'Instalação de Aplicativo/Software',
          'Problema com Pacote Office',
          'Problema com site',
          'Problema com internet',
        ],
      };

      for (const company of Object.keys(compCats)) {
        await repo.saveCompany(company);
        for (const cat of compCats[company]) {
          await repo.saveCompanyCategory(company, cat);
        }
      }

      // 4. Seed Ticket Fields (Form Builder Fields)
      const initialFields = [
        {
          id: 'assunto',
          label: 'Assunto',
          labelClient: 'Título',
          type: 'text',
          default: true,
          visible: true,
          agentReq: true,
          agentClose: true,
          clientSee: true,
          clientEdit: true,
          clientReq: true,
        },
        {
          id: 'tipo',
          label: 'Tipo',
          labelClient: 'Tipo',
          type: 'dropdown',
          default: true,
          visible: true,
          agentReq: false,
          agentClose: true,
          clientSee: true,
          clientEdit: true,
          clientReq: true,
          options: compCats['Filtros Brasil'],
        },
        { id: 'status', label: 'Status', labelClient: 'Status', type: 'system', default: true, visible: true },
        { id: 'prioridade', label: 'Prioridade', labelClient: 'Prioridade', type: 'system', default: true, visible: true },
        { id: 'grupo', label: 'Grupo', labelClient: 'Grupo', type: 'system', default: true, visible: true },
        { id: 'agente', label: 'Agente', labelClient: 'Agente', type: 'system', default: true, visible: true },
        {
          id: 'descricao',
          label: 'Descrição',
          labelClient: 'Descrição',
          type: 'textarea',
          default: true,
          visible: true,
          agentReq: true,
          agentClose: false,
          clientSee: true,
          clientEdit: true,
          clientReq: true,
        },
      ];

      for (const f of initialFields) {
        await repo.saveTicketField(f);
      }

      // 5. Seed Brand Configuration
      const initialBrand = {
        name: 'Tmax Ticket - Portal',
        initials: 'T',
        color: '#f97316',
        phone: '(11) 4034-2059',
        image: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
        portalName: 'HelpDesk - Tmax Tecnologia',
        portalInitials: 'T',
        portalColor: '#f97316',
        portalImage: 'data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMjUgNSBMNDggMjAuMyBMNDggNTEuNSBMMjUgMzYuMiBaIiBmaWxsPSIjZjk3MzE2Ii8+PHBhdGggZD0iTTI1IDQ4LjUgTDQ4IDYzLjggTDQ4IDk1IEwyNSA3OS43IFoiIGZpbGw9IiNmOTczMTYiLz48cGF0aCBkPSJNNTIgMjYgTDgwIDUwIEw1MiA3NCBaIiBmaWxsPSIjZjk3MzE2Ii8+PC9zdmc+',
        loginName: 'HelpDesk - Tmax Tecnologia',
      };
      await repo.saveBrand(initialBrand);

      // 6. Seed Notification Templates
      const initialNotif = {
        evtCreated: true,
        evtReply: true,
        evtClosed: true,
        adminEmail: 'ticket.consultoria@tmax.com.br',
        tplCreatedSubject: 'Chamado #{ticket} recebido com sucesso!',
        tplCreatedBody:
          'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico',
        tplReplySubject: 'Nova resposta no chamado #{ticket}',
        tplReplyBody:
          'Olá {nome},\n\nVocê recebeu uma nova resposta no seu chamado #{ticket}.\n\n💬 Resposta do suporte:\n\n{resposta}\n\nPara visualizar ou responder, acesse o portal.\n\nAtenciosamente,\n\nSuporte Técnico',
        tplResolvedSubject: 'Chamado #{ticket} resolvido!',
        tplResolvedBody:
          'Olá {nome},\n\nSeu chamado #{ticket} foi resolvido com sucesso! ✅\n\nFicamos à disposição para qualquer dúvida.\n\nPrecisando, é só nos chamar!\n\nAtenciosamente,\n\nSuporte Técnico',
      };
      await repo.saveNotifSettings(initialNotif);

      // 7. Seed Agents
      const initialAgents = [
        {
          name: 'Daniel Formigari',
          email: 'daniel.formigari@tmax.com.br',
          pass: '86463007',
          role: 'admin',
          group: 'TMAX',
          lastSeen: 'Agora',
          color: '#06b6d4',
          company: '',
        },
        {
          name: 'Rodrigo Siqueira',
          email: 'rodrigo.siqueira@tmax.com.br',
          pass: 'romana2024',
          role: 'admin',
          group: 'TMAX',
          lastSeen: 'Agora',
          color: '#f97316',
          company: '',
        },
        {
          name: 'Rodrigo Siqueira',
          email: 'rodsiqueira93@gmail.com',
          pass: 'romana2024',
          role: 'admin',
          group: 'TMAX',
          lastSeen: 'Agora',
          color: '#f97316',
          company: '',
        },
        {
          name: 'Fabio Trevisiol',
          email: 'fabio.trevisiol@tmax.com.br',
          pass: 'onlyfans',
          role: 'admin',
          group: 'TMAX',
          lastSeen: 'Agora',
          color: '#10b981',
          company: '',
        },
        {
          name: 'Roberta Alonso',
          email: 'roberta@mastersae.com.br',
          pass: '123',
          role: 'agent',
          group: 'MASTERSAE',
          lastSeen: 'Agora',
          color: '#8b5cf6',
          company: 'Filtros Brasil',
        },
        {
          name: 'Liferson Young',
          email: 'liferson@mastersae.com.br',
          pass: '123',
          role: 'agent',
          group: 'MASTERSAE',
          lastSeen: 'Agora',
          color: '#ef4444',
          company: 'Filtros Brasil',
        },
        {
          name: 'Andre Luis',
          email: 'andre.costa@tmax.com.br',
          pass: 'Biscoito*',
          role: 'admin',
          group: 'TMAX',
          lastSeen: 'Agora',
          color: '#8b5cf6',
          company: '',
        },
      ];

      for (const a of initialAgents) {
        await repo.saveAgent(a);
      }

      // 8. Seed Contacts (Clients)
      const initialContacts = [
        {
          name: 'Adriana Botelho',
          title: 'Coordenador Financeiro',
          company: 'Filtros Brasil',
          email: 'adriana.botelho@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Alessandro Barbosa',
          title: 'Vendas',
          company: 'Filtros Brasil',
          email: 'alessandro.barbosa@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ec4899',
        },
        {
          name: 'Almoxarifado Filtros Brasil',
          title: 'Almoxarifado',
          company: 'Filtros Brasil',
          email: 'almoxarifado@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Ana Santos',
          title: 'Financeiro',
          company: 'Filtros Brasil',
          email: 'ana.santos@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ec4899',
        },
        {
          name: 'Andre Silva',
          title: 'Financeiro',
          company: 'Filtros Brasil',
          email: 'andre.silva@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f59e0b',
        },
        {
          name: 'Andrea Santos',
          title: '',
          company: 'Filtros Brasil',
          email: 'andrea.santos@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#8b5cf6',
        },
        {
          name: 'Arthur Amorim',
          title: 'Suprimentos',
          company: 'Filtros Brasil',
          email: 'arthur.amorim@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#06b6d4',
        },
        {
          name: 'Beatriz Moreira',
          title: '',
          company: 'Filtros Brasil',
          email: 'beatriz.oliveira@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#10b981',
        },
        {
          name: 'Brenda Censi',
          title: 'Compras',
          company: 'Filtros Brasil',
          email: 'brenda.censi@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#84cc16',
        },
        {
          name: 'Bruno Rocha',
          title: 'Marketing',
          company: 'Filtros Brasil',
          email: 'bruno.rocha@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f59e0b',
        },
        {
          name: 'Cristiane Porto',
          title: 'RH',
          company: 'Filtros Brasil',
          email: 'cristiane.porto@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ef4444',
        },
        {
          name: 'Delvanio Alves',
          title: 'Suprimentos',
          company: 'Filtros Brasil',
          email: 'delvanio.alves@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Denis Galli',
          title: 'Diretor',
          company: 'Filtros Brasil',
          email: 'denis.galli@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#3b82f6',
        },
        {
          name: 'Eder Willian Pinheiro',
          title: 'PCP CD',
          company: 'Filtros Brasil',
          email: 'willian.pinheiro@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#84cc16',
        },
        {
          name: 'Ednilson Silva',
          title: 'Marketing',
          company: 'Filtros Brasil',
          email: 'ednilson.silva@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#8b5cf6',
        },
        {
          name: 'Expedicao CD',
          title: 'Expedicao',
          company: 'Filtros Brasil',
          email: 'expedicao.cd@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#8b5cf6',
        },
        {
          name: 'Fabiano Melo',
          title: 'Supervisor Producao',
          company: 'Filtros Brasil',
          email: 'fabiano.melo@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Iza Garcia',
          title: 'Recursos Humanos',
          company: 'Filtros Brasil',
          email: 'iza.garcia@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Jailton Mota',
          title: '',
          company: 'Filtros Brasil',
          email: 'jailton.mota@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ef4444',
        },
        {
          name: 'Jessica Serafina',
          title: '',
          company: 'Filtros Brasil',
          email: 'jessica.serafina@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Leonardo Almeida',
          title: 'Financeiro',
          company: 'Filtros Brasil',
          email: 'leonardo.almeida@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Luan Cardoso',
          title: 'Vendas',
          company: 'Filtros Brasil',
          email: 'luan.cardoso@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Luiz Henrique',
          title: '',
          company: 'Filtros Brasil',
          email: 'luiz.henrique@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#06b6d4',
        },
        {
          name: 'Manutencao',
          title: '',
          company: 'Filtros Brasil',
          email: 'manutencao@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#06b6d4',
        },
        {
          name: 'Maria Eduarda',
          title: '',
          company: 'Filtros Brasil',
          email: 'maria.eduarda@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ec4899',
        },
        {
          name: 'Maria Souza',
          title: 'PCP',
          company: 'Filtros Brasil',
          email: 'maria.souza@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#10b981',
        },
        {
          name: 'Pedro Dickfeldt',
          title: 'Analista de Desenvolvimento de Produtos',
          company: 'Filtros Brasil',
          email: 'pedro.dickfeldt@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ef4444',
        },
        {
          name: 'Pedro Niza',
          title: '',
          company: 'Filtros Brasil',
          email: 'pedro.niza@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#3b82f6',
        },
        {
          name: 'Producao',
          title: '',
          company: 'Filtros Brasil',
          email: 'producao@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#a855f7',
        },
        {
          name: 'Rafael Delaqua',
          title: 'Gestor de Engenharia',
          company: 'Filtros Brasil',
          email: 'rafael.delaqua@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#3b82f6',
        },
        {
          name: 'Rafael Toledo',
          title: '',
          company: 'Filtros Brasil',
          email: 'rafael.toledo@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ef4444',
        },
        {
          name: 'Raquel Galli',
          title: 'Diretora',
          company: 'Filtros Brasil',
          email: 'raquel.galli@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#a855f7',
        },
        {
          name: 'Renata Vernalha',
          title: 'Gestora',
          company: 'Filtros Brasil',
          email: 'renata.vernalha@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#10b981',
        },
        {
          name: 'Sarah Olanda',
          title: 'Recursos Humanos',
          company: 'Filtros Brasil',
          email: 'sarah.olanda@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#84cc16',
        },
        {
          name: 'Silvana Lima',
          title: 'Qualidade',
          company: 'Filtros Brasil',
          email: 'silvana.lima@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f97316',
        },
        {
          name: 'Veronica',
          title: '',
          company: 'Filtros Brasil',
          email: 'veronica.mendez@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#f59e0b',
        },
        {
          name: 'Victor Bertos',
          title: 'Diretor de Operacoes',
          company: 'Filtros Brasil',
          email: 'victor.bertos@filtrosbrasil.com.br',
          phone: '',
          pass: 'Fb@102030',
          color: '#ec4899',
        },
        {
          name: 'Andre',
          title: 'Analista',
          email: 'andre@1tabeliao.com.br',
          company: '1º Tabelião',
          phone: '',
          pass: '123',
          color: '#10b981',
        },
        {
          name: 'andre',
          title: 'analista',
          email: 'andre@saeki.com.br',
          company: 'Saeki',
          phone: '',
          pass: '123',
          color: '#10b981',
        },
        {
          name: 'Andre',
          title: 'Analista',
          email: 'andre.costa@cosbrasilcosmetico.com.br',
          company: 'Cosbrasil',
          phone: '',
          pass: '123',
          color: '#10b981',
        },
      ];

      for (const c of initialContacts) {
        await repo.saveContact(c);
      }

      console.log('Seeding process finished successfully.');
    } catch (error) {
      console.error('seedIfNeeded failed:', error);
    }
  }
}
export const dbService = new DbService();
