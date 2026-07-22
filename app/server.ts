import express from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { dbService } from './src/services/db.service.ts';
import { DbRepository } from './src/repositories/db.repository.ts';
import { emailService } from './src/services/email.service.ts';
import bcrypt from 'bcrypt';
import { secureHeaders, sessionMiddleware, loginLimiter, resolveIdentity } from './src/middleware/auth.middleware.ts';

import { authRouter } from './src/routes/auth.routes.ts';
import { ticketRouter } from './src/routes/ticket.routes.ts';
import { companyRouter } from './src/routes/company.routes.ts';
import { auditService } from './src/services/audit.service.ts';
import { db } from './src/db/index.ts';
import {
  companies,
  contacts,
  agents,
  tickets,
  replies as repliesTable,
  auditLogs,
  ticketEvents,
  notifications,
  templates,
  ticketRelationships,
  ticketApprovals,
  articles,
  userSessions,
  slas,
} from './src/db/schema.ts';
import { and, eq, lt, or, like, desc as descOrder, sql } from 'drizzle-orm';

const repo = new DbRepository();

// Create attachments upload directory synchronously
const uploadDir = path.join(process.cwd(), 'uploads', 'attachments');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'attach-' + uniqueSuffix + ext);
  },
});

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'];

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB limit per file
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Formato de arquivo não permitido: ${ext}`));
    }
  },
});

let sseClients: any[] = [];

function triggerDbUpdate() {
  sseClients.forEach(client => {
    try {
      client.write('data: db_updated\n\n');
      if (typeof client.flush === 'function') {
        client.flush();
      }
    } catch (e) {
      // Client is dead or disconnected
    }
  });
}

// Send a heartbeat (keep-alive) comment every 15 seconds to prevent connection drops by proxies/Cloud Run
setInterval(() => {
  sseClients.forEach(client => {
    try {
      client.write(': heartbeat\n\n');
      if (typeof client.flush === 'function') {
        client.flush();
      }
    } catch (e) {
      // Client is dead or disconnected
    }
  });
}, 15000);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Global Security Middlewares
  app.use(secureHeaders);
  app.use(sessionMiddleware);
  
  // JSON parsing with size limit for base64 ticket attachments
  app.use(express.json({ limit: '10mb' }));

  // Serve attachments statically
  app.use('/uploads/attachments', express.static(uploadDir));

  // Run Database Seeding on startup
  try {
    await dbService.seedIfNeeded();
  } catch (err) {
    console.error('Seeding on startup failed:', err);
  }

  // --- API ROUTES ---
  app.use('/api/auth', loginLimiter, authRouter);
  
  // Apply identity resolution to protected routes
  // For now, apply to tickets and companies. We might need to adjust based on route requirements.
  // Using a path prefix to apply to all /api routes except public ones.
  app.use('/api/tickets', resolveIdentity, ticketRouter);
  app.use('/api/companies', resolveIdentity, companyRouter);

  // --- UTILITY SECURITY FUNCTIONS & MIDDLEWARE ---
  function auditLog(email: string, action: string, success: boolean) {
    const timestamp = new Date().toISOString();
    console.log(`[AUDIT LOG][${timestamp}] Usuário: ${email} | Ação: ${action} | Status: ${success ? 'SUCESSO' : 'NEGADO (403)'}`);
  }

  function getRequestUser(req: any) {
    const email = req.headers['x-user-email'] || req.headers['X-User-Email'];
    const type = req.headers['x-user-type'] || req.headers['X-User-Type'];
    return {
      email: typeof email === 'string' ? email.toLowerCase().trim() : '',
      type: typeof type === 'string' ? type.trim() : ''
    };
  }

  const restrictSettings = (req: any, res: any, next: any) => {
    const { email } = getRequestUser(req);
    if (email === 'roberta@mastersae.com.br' || email === 'liferson@mastersae.com.br') {
      auditLog(email, `Tentativa de acesso não autorizada a endpoint de Configurações: ${req.method} ${req.path}`, false);
      return res.status(403).json({ error: 'Acesso Negado. Você não tem permissão para acessar as Configurações.' });
    }
    next();
  };

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // SSE Event Stream for real-time updates
  app.get('/api/events', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('data: connected\n\n');
    if (typeof (res as any).flush === 'function') {
      (res as any).flush();
    }
    sseClients.push(res);
    
    req.on('close', () => {
      sseClients = sseClients.filter(c => c !== res);
    });
  });

  // Unified State Sync (Loads complete snapshot from database)
  app.get('/api/db', async (req, res) => {
    try {
      const data = await dbService.getFullDb();
      
      const { email, type } = getRequestUser(req);
      if (email && type === 'admin') {
        const agents = await repo.getAgents();
        const agent = agents.find((a) => a.email.toLowerCase() === email.toLowerCase());
        if (agent) {
          const lowerEmail = email.toLowerCase().trim();
          
          if (lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br') {
            const permittedCompany = 'Filtros Brasil';
            
            // Permitted contact IDs belonging to Filtros Brasil
            const permittedContactIds = new Set(
              data.contacts
                .filter((c: any) => c.company && c.company.toLowerCase().trim() === permittedCompany.toLowerCase())
                .map((c: any) => c.id)
            );
            
            // Tickets: Filtros Brasil AND assigned to themselves
            data.tickets = data.tickets.filter((t: any) => {
              const isAssignedToSelf = t.agent === agent.id;
              const belongsToPermittedCompany = permittedContactIds.has(t.contactId);
              return belongsToPermittedCompany && isAssignedToSelf;
            });
            
            // Contacts: Filtros Brasil
            data.contacts = data.contacts.filter((c: any) => c.company && c.company.toLowerCase().trim() === permittedCompany.toLowerCase());
            
            auditLog(email, 'Acesso ao Banco de Dados (Filtrado para Filtros Brasil + Atribuídos a si mesmo)', true);
          } else if (agent.role !== 'admin') {
            const allowedCompanies = (agent.companiesPermitted || '')
              .split(',')
              .map((c: string) => c.trim().toLowerCase())
              .filter(Boolean);
            
            const allowedContactIds = new Set(
              data.contacts
                .filter((c: any) => c.company && allowedCompanies.includes(c.company.toLowerCase().trim()))
                .map((c: any) => c.id)
            );
            
            data.tickets = data.tickets.filter((t: any) => {
              return allowedContactIds.has(t.contactId);
            });
            
            data.contacts = data.contacts.filter((c: any) => c.company && allowedCompanies.includes(c.company.toLowerCase().trim()));
            
            auditLog(email, `Acesso ao Banco de Dados (Filtrado pelas empresas: ${agent.companiesPermitted || 'Nenhuma'})`, true);
          } else {
            auditLog(email, 'Acesso ao Banco de Dados (Completo)', true);
          }
        }
      }
      
      res.json(data);
    } catch (err: any) {
      console.error('GET /api/db failed:', err);
      res.status(500).json({ error: err.message || 'Failed to fetch database.' });
    }
  });

  // Unified State Sync (Saves updates to PostgreSQL)
  app.post('/api/db', async (req, res) => {
    try {
      const { email, type } = getRequestUser(req);
      
      let isFullAdmin = false;
      let agent: any = null;

      if (email && type === 'admin') {
        const agents = await repo.getAgents();
        agent = agents.find((a) => a.email.toLowerCase() === email.toLowerCase());
        if (agent) {
          const lowerEmail = email.toLowerCase().trim();
          const isRobertaOrLiferson = lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
          if (agent.role === 'admin' && !isRobertaOrLiferson) {
            isFullAdmin = true;
          }
        }
      }

      if (!isFullAdmin) {
        // Strip administrative and metadata tables from incoming payload so they aren't overwritten or deleted!
        delete req.body.agents;
        delete req.body.companies;
        delete req.body.brand;
        delete req.body.ticketFields;
        delete req.body.notifSettings;
        delete req.body.groups;
        delete req.body.categories;
        delete req.body.categoriesByCompany;

        if (type === 'user') {
          // Clients/contacts should not sync contacts table
          delete req.body.contacts;
        }

        if (agent) {
          const lowerEmail = email.toLowerCase().trim();
          const isRobertaOrLiferson = lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
          const permittedCompanies = isRobertaOrLiferson
            ? ['filtros brasil']
            : (agent.companiesPermitted || '')
                .split(',')
                .map((c: string) => c.trim().toLowerCase())
                .filter(Boolean);
          
          if (req.body.contacts && Array.isArray(req.body.contacts)) {
            req.body.contacts = req.body.contacts.filter((c: any) => {
              return c.company && permittedCompanies.includes(c.company.toLowerCase().trim());
            });
          }
          
          if (req.body.tickets && Array.isArray(req.body.tickets)) {
            const dbContacts = await repo.getContacts();
            const dbContactsMap = new Map(dbContacts.map((c) => [c.id, c]));
            
            req.body.tickets = req.body.tickets.filter((t: any) => {
              const contact = dbContactsMap.get(t.contactId);
              const companyName = contact ? contact.company : '';
              const companyAllowed = companyName && permittedCompanies.includes(companyName.toLowerCase().trim());
              
              if (isRobertaOrLiferson) {
                return companyAllowed && t.agent === agent.id;
              }
              return companyAllowed;
            });
          }
        } else if (type === 'user') {
          // Ensure client/contact users can only sync tickets that belong to their contact record
          const dbContacts = await repo.getContacts();
          const clientContact = dbContacts.find((c) => c.email.toLowerCase() === email.toLowerCase());
          if (clientContact) {
            if (req.body.tickets && Array.isArray(req.body.tickets)) {
              req.body.tickets = req.body.tickets.filter((t: any) => t.contactId === clientContact.id);
            }
          } else {
            // Unidentified user, strip tickets
            delete req.body.tickets;
          }
        }
        
        auditLog(email, 'Sincronização de Banco de Dados (Payload filtrado por permissão)', true);
      } else {
        auditLog(email, 'Sincronização de Banco de Dados (Completo)', true);
      }
      
      const result = await dbService.syncFullDb(req.body, email);
      triggerDbUpdate();
      res.json(result);
    } catch (err: any) {
      console.error('POST /api/db failed:', err);
      res.status(500).json({ error: err.message || 'Failed to synchronize database.' });
    }
  });

  // Authenticate Contact/Client
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, pass } = req.body;
      if (!email || !pass) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const contactsList = await repo.getContacts();
      const user = contactsList.find((c) => c.email.toLowerCase() === email.toLowerCase().trim());

      if (user) {
        let isPassValid = false;
        if (user.passHash) {
          isPassValid = await bcrypt.compare(pass, user.passHash);
        } else if (user.pass === pass) {
          isPassValid = true;
          try {
            const hash = await bcrypt.hash(pass, 12);
            user.passHash = hash;
            await repo.saveContact(user);
          } catch (e) {}
        }

        if (isPassValid) {
          return res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, company: user.company, avatar: user.avatar } });
        }
      }
      res.status(401).json({ success: false, error: 'Invalid credentials.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Login failed.' });
    }
  });

  // Authenticate Agent/Admin
  app.post('/api/auth/admin-login', async (req, res) => {
    try {
      const { email, pass } = req.body;
      if (!email || !pass) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const agentsList = await repo.getAgents();
      const agent = agentsList.find((a) => a.email.toLowerCase() === email.toLowerCase().trim());

      if (agent) {
        if (!agent.active) {
          return res.status(403).json({ success: false, error: 'Sua conta de agente está desabilitada.' });
        }
        let isPassValid = false;
        if (agent.passHash) {
          isPassValid = await bcrypt.compare(pass, agent.passHash);
        } else if (agent.pass === pass) {
          isPassValid = true;
          try {
            const hash = await bcrypt.hash(pass, 12);
            agent.passHash = hash;
            await repo.saveAgent(agent);
          } catch (e) {}
        }

        if (isPassValid) {
          return res.json({
            success: true,
            agent: { id: agent.id, name: agent.name, email: agent.email, role: agent.role, group: agent.group, avatar: agent.avatar },
          });
        }
      }
      res.status(401).json({ success: false, error: 'Invalid credentials.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Admin login failed.' });
    }
  });

  // User Profile Endpoints
  app.post('/api/profile/change-password', async (req, res) => {
    try {
      const { userId, userType, currentPass, newPass } = req.body;
      if (!userId || !userType || !currentPass || !newPass) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
      }

      if (userType === 'user' || userType === 'contact') {
        const contactsList = await repo.getContacts();
        const contact = contactsList.find((c) => c.id === userId);
        if (!contact) {
          return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        if (contact.pass !== currentPass) {
          return res.status(400).json({ error: 'Senha atual incorreta.' });
        }
        contact.pass = newPass;
        await repo.saveContact(contact);
        return res.json({ success: true, message: 'Senha alterada com sucesso.' });
      } else if (userType === 'admin' || userType === 'agent') {
        const agentsList = await repo.getAgents();
        const agent = agentsList.find((a) => a.id === userId);
        if (!agent) {
          return res.status(404).json({ error: 'Agente não encontrado.' });
        }
        if (agent.pass !== currentPass) {
          return res.status(400).json({ error: 'Senha atual incorreta.' });
        }
        agent.pass = newPass;
        await repo.saveAgent(agent);
        return res.json({ success: true, message: 'Senha alterada com sucesso.' });
      } else {
        return res.status(400).json({ error: 'Tipo de usuário inválido.' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao alterar a senha.' });
    }
  });

  app.post('/api/profile/upload-avatar', upload.single('avatar'), async (req, res) => {
    try {
      const { userId, userType } = req.body;
      if (!userId || !userType) {
        return res.status(400).json({ error: 'ID do usuário e tipo são obrigatórios.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Nenhuma foto foi enviada.' });
      }

      const fileUrl = `/uploads/attachments/${req.file.filename}`;

      if (userType === 'user' || userType === 'contact') {
        const contactsList = await repo.getContacts();
        const contact = contactsList.find((c) => c.id === userId);
        if (!contact) {
          return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        contact.avatar = fileUrl;
        await repo.saveContact(contact);
        return res.json({ success: true, avatarUrl: fileUrl });
      } else if (userType === 'admin' || userType === 'agent') {
        const agentsList = await repo.getAgents();
        const agent = agentsList.find((a) => a.id === userId);
        if (!agent) {
          return res.status(404).json({ error: 'Agente não encontrado.' });
        }
        agent.avatar = fileUrl;
        await repo.saveAgent(agent);
        return res.json({ success: true, avatarUrl: fileUrl });
      } else {
        return res.status(400).json({ error: 'Tipo de usuário inválido.' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao carregar avatar.' });
    }
  });

  // Memory store for password reset tokens
  interface ResetToken {
    email: string;
    type: 'contact' | 'agent';
    expiresAt: number;
  }
  const resetTokens = new Map<string, ResetToken>();

  // Request Password Reset & Account Activation
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { email, isActivation } = req.body;
      if (!email) {
        return res.status(400).json({ error: 'E-mail é obrigatório.' });
      }

      // Check contacts first
      const contactsList = await repo.getContacts();
      const contact = contactsList.find((c) => c.email.toLowerCase() === email.toLowerCase());

      // Check agents next
      const agentsList = await repo.getAgents();
      const agent = agentsList.find((a) => a.email.toLowerCase() === email.toLowerCase());

      if (!contact && !agent) {
        return res.status(404).json({ error: 'Nenhum usuário ou analista encontrado com este e-mail.' });
      }

      const type = contact ? 'contact' : 'agent';
      const name = contact ? contact.name : agent!.name;

      // Generate secure token
      const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      resetTokens.set(token, {
        email: email.toLowerCase(),
        type,
        expiresAt: isActivation ? (Date.now() + 24 * 60 * 60 * 1000) : (Date.now() + 30 * 60 * 1000) // 24 hours for activation, 30 min for reset
      });

      // Construct reset URL
      const resetUrl = `${req.protocol}://${req.get('host')}/?resetToken=${token}`;

      // Retrieve custom notification settings for adminEmail fallback
      const settings = await repo.getNotifSettings().catch(() => null);
      const adminEmail = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';

      const subject = isActivation ? 'Ativação de Conta - Tmax Desk' : 'Redefinição de Senha - Tmax Desk';
      const bodyText = isActivation
        ? `Olá ${name},\n\nSua conta no Tmax Desk foi criada com sucesso!\n\nPara ativar sua conta e escolher sua senha de acesso, clique no link abaixo ou cole-o no seu navegador:\n\n${resetUrl}\n\nEste link é válido por 24 horas.\n\nAtenciosamente,\nSuporte Técnico Tmax Desk`
        : `Olá ${name},\n\nRecebemos uma solicitação para redefinir a senha da sua conta Tmax Desk associada a este e-mail.\n\nPara escolher uma nova senha, clique no link abaixo ou cole-o no seu navegador:\n\n${resetUrl}\n\nEste link é válido por 30 minutos.\n\nSe você não solicitou esta redefinição, pode ignorar este e-mail com segurança.\n\nAtenciosamente,\nSuporte Técnico Tmax Desk`;

      const emailResult = await emailService.sendCustomEmail(email, subject, bodyText, adminEmail);

      res.json({
        success: true,
        message: isActivation ? 'E-mail de ativação enviado com sucesso.' : 'Link de redefinição de senha enviado com sucesso por e-mail.',
        emailResult
      });
    } catch (err: any) {
      console.error('Forgot password endpoint failed:', err);
      res.status(500).json({ error: err.message || 'Erro ao processar solicitação de redefinição de senha.' });
    }
  });

  // Execute Password Reset
  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        return res.status(400).json({ error: 'Token e nova senha são obrigatórios.' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres.' });
      }

      const tokenData = resetTokens.get(token);
      if (!tokenData) {
        return res.status(400).json({ error: 'Token de redefinição inválido.' });
      }

      if (tokenData.expiresAt < Date.now()) {
        resetTokens.delete(token);
        return res.status(400).json({ error: 'Este link de redefinição já expirou.' });
      }

      const { email, type } = tokenData;

      if (type === 'contact') {
        const contactsList = await repo.getContacts();
        const contact = contactsList.find((c) => c.email.toLowerCase() === email);
        if (!contact) {
          return res.status(404).json({ error: 'Cliente correspondente não foi encontrado.' });
        }
        contact.pass = newPassword;
        await repo.saveContact(contact);
      } else {
        const agentsList = await repo.getAgents();
        const agent = agentsList.find((a) => a.email.toLowerCase() === email);
        if (!agent) {
          return res.status(404).json({ error: 'Analista correspondente não foi encontrado.' });
        }
        agent.pass = newPassword;
        await repo.saveAgent(agent);
      }

      // Remove the token once used
      resetTokens.delete(token);

      res.json({ success: true, message: 'Senha redefinida com sucesso!' });
    } catch (err: any) {
      console.error('Reset password endpoint failed:', err);
      res.status(500).json({ error: err.message || 'Erro ao redefinir a senha.' });
    }
  });

  // --- REST ENDPOINTS FOR STANDARD CRUD (COMPANIES) ---
  app.get('/api/companies', async (req, res) => {
    try {
      const companiesList = await repo.getCompanies();
      const categoriesList = await repo.getCategories();
      const relations = await repo.getCompanyCategoriesRelations();

      const result = companiesList.map((comp) => {
        const compCats = relations
          .filter((r) => r.companyId === comp.id)
          .map((r) => {
            const cat = categoriesList.find((c) => c.id === r.categoryId);
            return cat ? cat.name : null;
          })
          .filter(Boolean);

        return {
          ...comp,
          categories: compCats,
        };
      });

      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/companies', async (req, res) => {
    try {
      const { name, categories: allowedCats } = req.body;
      const result = await repo.saveCompany(name);
      const company = result[0];

      if (company && Array.isArray(allowedCats)) {
        const dbCategories = await repo.getCategories();
        await repo.deleteCompanyCategoryRelationsByCompany(company.id);
        
        // Also update legacy table categoriesByCompany for backwards compatibility
        await repo.deleteCompanyCategories(company.name);

        for (const catName of allowedCats) {
          const catObj = dbCategories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
          if (catObj) {
            await repo.saveCompanyCategoryRelation(company.id, catObj.id);
          }
          // Save to legacy table as well
          await repo.saveCompanyCategory(company.name, catName);
        }
      }

      res.json(company);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/companies/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const result = await repo.deleteCompany(id);
      res.json({ success: true, deleted: result[0] });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- REST ENDPOINTS FOR AGENTS ---
  app.delete('/api/agents/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const result = await repo.deleteAgent(id);
      triggerDbUpdate();
      res.json({ success: true, deleted: result });
    } catch (err: any) {
      console.error('Delete agent failed:', err);
      res.status(500).json({ error: err.message || 'Failed to delete agent.' });
    }
  });

  app.post('/api/agents/:id/toggle-active', async (req, res) => {
    try {
      const { id } = req.params;
      const { active } = req.body;
      if (active === undefined) {
        return res.status(400).json({ error: 'Active field is required.' });
      }

      const agentsList = await repo.getAgents();
      const agent = agentsList.find((a) => a.id === id);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }

      agent.active = active;
      await repo.saveAgent(agent);
      triggerDbUpdate();
      res.json({ success: true, agent });
    } catch (err: any) {
      console.error('Toggle active failed:', err);
      res.status(500).json({ error: err.message || 'Failed to toggle active status.' });
    }
  });

  // --- REST ENDPOINTS FOR TICKETS ---
  app.get('/api/tickets', async (req, res) => {
    try {
      let list = await repo.getTickets();

      const { email, type } = getRequestUser(req);
      if (email && type === 'admin') {
        const agents = await repo.getAgents();
        const agent = agents.find((a) => a.email.toLowerCase() === email.toLowerCase());
        if (agent) {
          const lowerEmail = email.toLowerCase().trim();
          const isRobertaOrLiferson = lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';

          if (isRobertaOrLiferson) {
            const dbContacts = await repo.getContacts();
            const dbContactsMap = new Map(dbContacts.map((c) => [c.id, c]));
            list = list.filter((t: any) => {
              const contact = dbContactsMap.get(t.contactId);
              const companyName = contact ? contact.company : '';
              return companyName && companyName.toLowerCase().trim() === 'filtros brasil' && t.agentId === agent.id;
            });
          } else if (agent.role !== 'admin') {
            const allowedCompanies = (agent.companiesPermitted || '')
              .split(',')
              .map((c: string) => c.trim().toLowerCase())
              .filter(Boolean);

            const dbContacts = await repo.getContacts();
            const dbContactsMap = new Map(dbContacts.map((c) => [c.id, c]));
            list = list.filter((t: any) => {
              const contact = dbContactsMap.get(t.contactId);
              const companyName = contact ? contact.company : '';
              return companyName && allowedCompanies.includes(companyName.toLowerCase().trim());
            });
          }
        }
      }
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tickets', async (req, res) => {
    try {
      let { ticket, contactUuid, agentUuid } = req.body;

      // Auto-assign Roberta Alonso for Filtros Brasil company + Problemas com ToTvs / Ticket category
      if (contactUuid && ticket && ticket.cat === 'Problemas com ToTvs / Ticket') {
        const contacts = await repo.getContacts();
        const contactObj = contacts.find((c) => c.id === contactUuid);
        if (contactObj && contactObj.company === 'Filtros Brasil') {
          const agents = await repo.getAgents();
          const roberta = agents.find((a) => a.email.toLowerCase() === 'roberta@mastersae.com.br');
          if (roberta && roberta.active) {
            agentUuid = roberta.id;
            ticket.agent = roberta.id;
            ticket.group = roberta.group || 'MASTERSAE';
          }
        }
      }

      const result = await repo.saveTicket(ticket, contactUuid, agentUuid);
      const savedTicket = result[0];

      // Try sending email in the background without blocking the API response
      if (savedTicket && contactUuid) {
        repo.getContacts()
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
              ).then((emailRes) => {
                console.log(`Auto-notif email sent for ticket #${savedTicket.id}: success=${emailRes.success}`, emailRes.error || '');
              }).catch((e) => {
                console.error(`Auto-notif email sending error for ticket #${savedTicket.id}:`, e);
              });
            }
          })
          .catch((e) => {
            console.error('Failed to fetch contact for auto-notif email:', e);
          });
      }

      // Send immediate notification to assigned agent
      if (savedTicket && agentUuid) {
        repo.getAgents()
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
              ).then((emailRes) => {
                console.log(`Auto-assign notification sent to agent ${agentObj.email}: success=${emailRes.success}`);
              }).catch((e) => {
                console.error(`Auto-assign notification sending error:`, e);
              });
            }
          })
          .catch((e) => {
            console.error('Failed to fetch agent for auto-assign notification:', e);
          });
      }

      triggerDbUpdate();
      res.json(savedTicket);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create ticket with attachments using multipart/form-data
  app.post('/api/tickets/upload', upload.array('attachments'), async (req, res) => {
    try {
      const { title, cat, desc, contactId, prio, status } = req.body;
      if (!title || !desc || !contactId) {
        return res.status(400).json({ error: 'Título, descrição e ID do contato são obrigatórios.' });
      }

      const { email: actorEmail, type: actorType } = getRequestUser(req);

      // 1. Fetch contact to verify and get company for auto-assignment rules
      const contacts = await repo.getContacts();
      const contactObj = contacts.find((c) => c.id === contactId);
      if (!contactObj) {
        return res.status(404).json({ error: 'Contato não encontrado.' });
      }

      let assignedAgentId: string | null = null;
      let assignedGroup: string | null = null;

      // Auto-assign Roberta Alonso for Filtros Brasil company + Problemas com ToTvs / Ticket category
      if (contactObj.company === 'Filtros Brasil' && cat === 'Problemas com ToTvs / Ticket') {
        const agents = await repo.getAgents();
        const roberta = agents.find((a) => a.email.toLowerCase() === 'roberta@mastersae.com.br');
        if (roberta && roberta.active) {
          assignedAgentId = roberta.id;
          assignedGroup = roberta.group || 'MASTERSAE';
        }
      }

      // Check if actor is an agent
      let agentObj = null;
      if (actorType === 'admin' && actorEmail) {
        const agents = await repo.getAgents();
        agentObj = agents.find(a => a.email.toLowerCase() === actorEmail.toLowerCase());
      }

      // 2. Save the ticket in PostgreSQL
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

      const result = await repo.saveTicket(ticketPayload, contactId, assignedAgentId);
      const savedTicket = result[0];

      if (!savedTicket) {
        return res.status(500).json({ error: 'Falha ao salvar o chamado.' });
      }

      // If actor is an agent, register initial reply in history
      if (agentObj && savedTicket) {
        const creatorText = `Chamado criado por ${agentObj.name} em nome de ${contactObj.name}.`;
        await repo.saveReply({
          author: agentObj.name,
          role: 'agent',
          text: creatorText,
          date: new Date()
        }, savedTicket.id);
      }

      // 3. Process the uploaded files from multer and save their metadata
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files as Express.Multer.File[]) {
          await repo.saveAttachment({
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

      // 4. Send ticket creation email in the background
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
        ).then((emailRes) => {
          console.log(`Auto-notif email sent for ticket #${savedTicket.id}: success=${emailRes.success}`);
        }).catch((e) => {
          console.error(`Auto-notif email sending error for ticket #${savedTicket.id}:`, e);
        });
      }

      // Send immediate notification to assigned agent
      if (savedTicket && assignedAgentId) {
        repo.getAgents()
          .then((agents) => {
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
              ).then((emailRes) => {
                console.log(`Auto-assign notification sent to agent ${agentObj.email}: success=${emailRes.success}`);
              }).catch((e) => {
                console.error(`Auto-assign notification sending error:`, e);
              });
            }
          })
          .catch((e) => {
            console.error('Failed to fetch agent for auto-assign notification:', e);
          });
      }

      // 5. Get and return full updated database snapshot so the client is perfectly in sync
      const fullDb = await dbService.getFullDb();
      triggerDbUpdate();
      res.json({ success: true, ticket: savedTicket, db: fullDb });
    } catch (err: any) {
      console.error('File upload ticket creation failed:', err);
      res.status(500).json({ error: err.message || 'Erro interno ao processar upload.' });
    }
  });

  // Dedicated endpoint for testing ticket creation with real creation email
  app.post('/api/tickets/test-email', async (req, res) => {
    try {
      const { title, desc, cat, email, name } = req.body;
      if (!title || !desc || !email || !name) {
        return res.status(400).json({ error: 'Title, description, email and name are required.' });
      }

      // 1. Find or create a contact (client) for this email
      const contacts = await repo.getContacts();
      let contact = contacts.find((c) => c.email.toLowerCase() === email.toLowerCase());
      if (!contact) {
        const newContact = {
          name,
          email,
          pass: 'Fb@102030', // default company pass
          company: 'Filtros Brasil',
          title: 'Cliente de Teste',
          color: '#f97316',
        };
        const saved = await repo.saveContact(newContact);
        if (saved && saved[0]) {
          contact = saved[0];
        }
      }

      if (!contact) {
        return res.status(500).json({ error: 'Failed to find or create contact.' });
      }

      // 2. Generate a unique ticket ID and save the ticket in PostgreSQL
      const allTickets = await repo.getTickets();
      const nextId = allTickets.length ? Math.max(...allTickets.map((t) => t.id)) + 1 : 1;

      const ticketPayload = {
        id: nextId,
        title,
        desc,
        cat: cat || 'Geral',
        prio: 'baixa',
        status: 'open',
        agent: '',
        group: '',
        created: new Date().toISOString(),
        closed: null,
        resolved: null,
        updated: new Date().toISOString(),
        origin: 'Teste de E-mail',
      };

      const savedResult = await repo.saveTicket(ticketPayload, contact.id, null);
      const savedTicket = savedResult && savedResult[0];

      // 3. Send HTML notification email
      const emailResult = await emailService.sendTicketCreationEmail(
        savedTicket || ticketPayload,
        email,
        name
      );

      res.json({
        success: true,
        ticket: savedTicket || ticketPayload,
        emailResult,
      });
    } catch (err: any) {
      console.error('API /api/tickets/test-email failed:', err);
      res.status(500).json({ error: err.message || 'Failed to execute email send test.' });
    }
  });

  // --- NOTIFICATION SETTINGS ENDPOINTS ---
  app.get('/api/settings/email', restrictSettings, async (req, res) => {
    try {
      const settings = await repo.getNotifSettings();
      res.json(settings);
    } catch (err: any) {
      console.error('GET /api/settings/email failed:', err);
      res.status(500).json({ error: err.message || 'Falha ao carregar as configurações de e-mail.' });
    }
  });

  app.put('/api/settings/email', restrictSettings, async (req, res) => {
    try {
      const settings = req.body;
      const result = await repo.saveNotifSettings(settings);
      res.json({ success: true, settings: result && result[0] });
    } catch (err: any) {
      console.error('PUT /api/settings/email failed:', err);
      res.status(500).json({ error: err.message || 'Falha ao salvar as configurações de e-mail.' });
    }
  });

  app.post('/api/settings/email/test', restrictSettings, async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ error: 'E-mail destinatário é obrigatório.' });
      }

      const settings = await repo.getNotifSettings();
      const adminEmail = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';

      // Test email using the Novo Chamado template
      const rawSubject = settings?.tplCreatedSubject || 'Chamado #{ticket} recebido com sucesso!';
      const rawBody = settings?.tplCreatedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico';

      const vars = {
        nome: 'Administrador de Teste',
        ticket: '999',
        data: new Date().toLocaleDateString('pt-BR'),
        hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        assunto: 'Teste SMTP - Tmax Desk',
        resposta: 'Esta é uma resposta de teste simulada para validação do template.',
      };

      const parsedSubject = emailService.replaceVariables(rawSubject, vars);
      const parsedBody = emailService.replaceVariables(rawBody, vars);

      const emailResult = await emailService.sendCustomEmail(
        email,
        parsedSubject,
        parsedBody,
        adminEmail
      );

      res.json(emailResult);
    } catch (err: any) {
      console.error('POST /api/settings/email/test failed:', err);
      res.status(500).json({ error: err.message || 'Falha ao enviar o e-mail de teste.' });
    }
  });

  app.post('/api/tickets/bulk-delete', async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids)) {
        return res.status(400).json({ error: 'IDs must be an array.' });
      }
      for (const id of ids) {
        await repo.deleteTicket(parseInt(id));
      }
      console.log(`[AUDITORIA] Operação em massa: Tickets [${ids.join(', ')}] foram excluídos do sistema por um Administrador.`);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/tickets/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const result = await repo.deleteTicket(id);
      console.log(`[AUDITORIA] Ticket #${id} foi excluído do sistema por um Administrador.`);
      res.json({ success: true, deleted: result[0] });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- INTERNAL NOTIFICATIONS ---
  app.get('/api/notifications', async (req, res) => {
    try {
      const email = req.headers['x-user-email'] as string || '';
      if (!email) return res.status(401).json({ error: 'User email is required in headers.' });
      const userNotifs = await db.select().from(notifications)
        .where(eq(notifications.userId, email.toLowerCase().trim()))
        .orderBy(descOrder(notifications.createdAt));
      res.json(userNotifs);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/notifications/:id/read', async (req, res) => {
    try {
      const id = req.params.id;
      await db.update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.id, id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/notifications/read-all', async (req, res) => {
    try {
      const email = req.headers['x-user-email'] as string || '';
      if (!email) return res.status(401).json({ error: 'User email is required.' });
      await db.update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, email.toLowerCase().trim()));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- TEMPLATES / RESPONDAS RÁPIDAS ---
  app.get('/api/templates', async (req, res) => {
    try {
      const list = await db.select().from(templates);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/templates', async (req, res) => {
    try {
      const { id, title, content, active } = req.body;
      
      if (id) {
        await db.update(templates)
          .set({ title, content, active: active !== false })
          .where(eq(templates.id, id));
        res.json({ success: true, id });
      } else {
        const result = await db.insert(templates).values({
          title,
          content,
          active: active !== false,
          createdAt: new Date(),
        }).returning({ id: templates.id });
        res.json({ success: true, id: result[0].id });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/templates/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await db.delete(templates).where(eq(templates.id, id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- TICKET RELATIONSHIPS ---
  app.get('/api/tickets/:id/relationships', async (req, res) => {
    try {
      const ticketId = parseInt(req.params.id);
      const list = await db.select().from(ticketRelationships)
        .where(or(
          eq(ticketRelationships.sourceTicketId, ticketId),
          eq(ticketRelationships.targetTicketId, ticketId)
        ));
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tickets/relationships', async (req, res) => {
    try {
      const { sourceTicketId, targetTicketId, type } = req.body;
      
      await db.insert(ticketRelationships).values({
        sourceTicketId: parseInt(sourceTicketId),
        targetTicketId: parseInt(targetTicketId),
        type: type || 'relacionado',
        createdAt: new Date(),
      });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/tickets/relationships/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await db.delete(ticketRelationships).where(eq(ticketRelationships.id, id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- APPROVAL FLOW ---
  app.get('/api/tickets/:id/approvals', async (req, res) => {
    try {
      const ticketId = parseInt(req.params.id);
      const list = await db.select().from(ticketApprovals)
        .where(eq(ticketApprovals.ticketId, ticketId))
        .orderBy(descOrder(ticketApprovals.createdAt));
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tickets/:id/approvals', async (req, res) => {
    try {
      const ticketId = parseInt(req.params.id);
      const { approverEmail, requestNotes } = req.body;
      const email = req.headers['x-user-email'] as string || 'system';
      
      const result = await db.insert(ticketApprovals).values({
        ticketId,
        approverEmail: approverEmail.toLowerCase().trim(),
        status: 'pending',
        notes: requestNotes || '',
        createdAt: new Date(),
      }).returning({ id: ticketApprovals.id });
      
      await db.insert(notifications).values({
        id: crypto.randomUUID(),
        userId: approverEmail.toLowerCase().trim(),
        title: 'Aprovação Solicitada',
        message: `O usuário ${email} solicitou sua aprovação para o Chamado #${ticketId}.`,
        isRead: false,
        createdAt: new Date(),
      });
      
      res.json({ success: true, id: result[0].id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/approvals/:id/action', async (req, res) => {
    try {
      const id = req.params.id;
      const { status, actionNotes } = req.body;
      
      const approval = await db.select().from(ticketApprovals).where(eq(ticketApprovals.id, id)).limit(1);
      if (approval.length === 0) return res.status(404).json({ error: 'Approval request not found.' });
      
      await db.update(ticketApprovals)
        .set({
          status,
          notes: actionNotes || '',
          processedAt: new Date(),
        })
        .where(eq(ticketApprovals.id, id));
        
      // Notify the agent assigned to the ticket
      const ticketObj = await db.select().from(tickets).where(eq(tickets.id, approval[0].ticketId)).limit(1);
      if (ticketObj.length > 0 && ticketObj[0].agentId) {
        const agentObj = await db.select().from(agents).where(eq(agents.id, ticketObj[0].agentId)).limit(1);
        if (agentObj.length > 0) {
          await db.insert(notifications).values({
            id: crypto.randomUUID(),
            userId: agentObj[0].email,
            title: status === 'approved' ? 'Aprovação Concedida' : 'Aprovação Rejeitada',
            message: `A solicitação de aprovação enviada para ${approval[0].approverEmail} no Chamado #${approval[0].ticketId} foi ${status === 'approved' ? 'CONCEDIDA' : 'REJEITADA'}.`,
            isRead: false,
            createdAt: new Date(),
          });
        }
      }
      
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- KNOWLEDGE BASE ---
  app.get('/api/articles', async (req, res) => {
    try {
      const list = await db.select().from(articles).orderBy(descOrder(articles.createdAt));
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/articles', async (req, res) => {
    try {
      const { id, title, content, category, active } = req.body;
      
      if (id) {
        await db.update(articles)
          .set({ title, content, category, active: active !== false })
          .where(eq(articles.id, id));
        res.json({ success: true, id });
      } else {
        const result = await db.insert(articles).values({
          title,
          content,
          category: category || 'Geral',
          active: active !== false,
          createdAt: new Date(),
        }).returning({ id: articles.id });
        res.json({ success: true, id: result[0].id });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/articles/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await db.delete(articles).where(eq(articles.id, id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/articles/suggest', async (req, res) => {
    try {
      const q = (req.query.q as string || '').trim().toLowerCase();
      if (!q) return res.json([]);
      const searchPattern = `%${q}%`;
      const list = await db.select().from(articles)
        .where(or(
          like(sql`lower(${articles.title})`, searchPattern),
          like(sql`lower(${articles.content})`, searchPattern)
        ))
        .limit(5);
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- SESSIONS ---
  app.get('/api/sessions', async (req, res) => {
    try {
      const email = req.headers['x-user-email'] as string || '';
      if (!email) return res.status(401).json({ error: 'User email is required.' });
      
      const list = await db.select().from(userSessions)
        .where(eq(userSessions.email, email.toLowerCase().trim()))
        .orderBy(descOrder(userSessions.lastAccess));
      res.json(list);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/sessions/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await db.delete(userSessions).where(eq(userSessions.id, id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- BACKUP ---
  app.post('/api/backup', async (req, res) => {
    try {
      const dbCompanies = await db.select().from(companies);
      const dbContacts = await db.select().from(contacts);
      const dbAgents = await db.select().from(agents);
      const dbTickets = await db.select().from(tickets);
      const dbReplies = await db.select().from(repliesTable);
      const dbTemplates = await db.select().from(templates);
      const dbArticles = await db.select().from(articles);

      const backupData = {
        exportedAt: new Date().toISOString(),
        companies: dbCompanies,
        contacts: dbContacts,
        agents: dbAgents,
        tickets: dbTickets,
        replies: dbReplies,
        templates: dbTemplates,
        articles: dbArticles,
      };

      const backupDir = path.join(process.cwd(), 'uploads', 'backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const filename = `backup-${Date.now()}.json`;
      fs.writeFileSync(path.join(backupDir, filename), JSON.stringify(backupData, null, 2));

      const email = req.headers['x-user-email'] as string || 'admin';
      auditService.logEvent(email, 'BACKUP_GENERATE', true, { filename });

      res.json({ success: true, downloadUrl: `/uploads/backups/${filename}`, filename });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  const backupDir = path.join(process.cwd(), 'uploads', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  app.use('/uploads/backups', express.static(backupDir));

  // --- POWER BI EMAIL ENDPOINTS ---
  app.get('/api/powerbi/check-pbix', (req, res) => {
    try {
      const pbixPath = path.join(process.cwd(), 'assets', 'dashboard.pbix');
      const exists = fs.existsSync(pbixPath);
      res.json({ available: exists });
    } catch (err) {
      res.json({ available: false });
    }
  });

  // STANDALONE PURE JS PDF GENERATOR WIZARDRY
  function generateSimplePDF(title: string, contentLines: string[]): Buffer {
    const body = [
      '%PDF-1.4',
      '1 0 obj',
      '<< /Type /Catalog /Pages 2 0 R >>',
      'endobj',
      '2 0 obj',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      'endobj',
      '3 0 obj',
      '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 595 842] /Contents 5 0 R >>',
      'endobj',
      '4 0 obj',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
      'endobj',
      '5 0 obj'
    ];

    // Construct text stream content
    let textStream = 'BT\n/F1 18 Tf\n50 780 Td\n(' + title + ') Tj\n';
    textStream += '/F1 12 Tf\n0 -30 Td\n'; // reset font size and spacing
    for (const line of contentLines) {
      // Escape parenthesis for PDF string format and strip non-ASCII
      const cleanLine = line
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // remove accentuation
        .replace(/[()]/g, '\\$&');
      textStream += '0 -20 Td\n(' + cleanLine + ') Tj\n';
    }
    textStream += 'ET';

    const streamBuffer = Buffer.from(textStream, 'utf-8');
    body.push('<< /Length ' + streamBuffer.length + ' >>');
    body.push('stream');
    
    const headerPart = body.join('\n') + '\n';
    const footerPart = '\nendstream\nendobj\nxref\n0 6\n0000000000 65535 f \ntrailer\n<< /Size 6 /Root 1 0 R >>\n%%EOF';
    
    return Buffer.concat([
      Buffer.from(headerPart, 'utf-8'),
      streamBuffer,
      Buffer.from(footerPart, 'utf-8')
    ]);
  }

  app.post('/api/powerbi/send-email', async (req, res) => {
    try {
      const { to, subject, bodyText, format, filters, tickets } = req.body;
      if (!to || !subject || !bodyText || !format) {
        return res.status(400).json({ error: 'To, subject, bodyText and format are required.' });
      }

      let attachmentName = '';
      let attachmentBuffer: Buffer;

      if (format === 'pbix') {
        const pbixPath = path.join(process.cwd(), 'assets', 'dashboard.pbix');
        if (!fs.existsSync(pbixPath)) {
          return res.status(400).json({ error: 'Arquivo original .pbix não está disponível para este demonstrativo.' });
        }
        attachmentName = 'dashboard.pbix';
        attachmentBuffer = fs.readFileSync(pbixPath);
      } else {
        // PDF generation
        attachmentName = 'Relatorio_Gerencial_TmaxDesk.pdf';
        
        // Prepare content lines for the PDF
        const contentLines: string[] = [];
        contentLines.push('Filtros ativos:');
        contentLines.push(`  Empresa: ${filters?.company || 'Todas'}`);
        contentLines.push(`  Periodo: ${filters?.period || 'Todo o Periodo'}`);
        if (filters?.start && filters?.end) {
          contentLines.push(`  Intervalo: de ${filters.start} ate ${filters.end}`);
        }
        contentLines.push('');
        contentLines.push('Indicadores de Desempenho:');
        
        const total = tickets ? tickets.length : 0;
        const resolved = tickets ? tickets.filter((t: any) => t.status === 'resolved' || t.status === 'closed').length : 0;
        const pending = total - resolved;
        const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        
        contentLines.push(`  Total de Chamados: ${total}`);
        contentLines.push(`  Resolvidos / Fechados: ${resolved}`);
        contentLines.push(`  Em Aberto / Andamento: ${pending}`);
        contentLines.push(`  Taxa de Resolucao: ${rate}%`);
        contentLines.push('');
        contentLines.push('Ultimos chamados filtrados:');
        
        // Add up to 15 ticket lines
        if (tickets && Array.isArray(tickets)) {
          const maxTickets = tickets.slice(0, 15);
          for (const t of maxTickets) {
            const statusLabel = t.status === 'open' ? 'Aberto' : t.status === 'progress' ? 'Em Andamento' : t.status === 'resolved' ? 'Resolvido' : 'Encerrado';
            contentLines.push(`  #${t.id} - ${t.title ? t.title.slice(0, 30) : ''}... | Status: ${statusLabel}`);
          }
          if (tickets.length > 15) {
            contentLines.push(`  ... e mais ${tickets.length - 15} chamados.`);
          }
        }

        attachmentBuffer = generateSimplePDF('Relatorio Gerencial - Tmax Desk', contentLines);
      }

      const emailResult = await emailService.sendEmailWithAttachment(
        to,
        subject,
        bodyText,
        attachmentName,
        attachmentBuffer
      );

      res.json(emailResult);
    } catch (err: any) {
      console.error('POST /api/powerbi/send-email failed:', err);
      res.status(500).json({ error: err.message || 'Falha ao enviar e-mail.' });
    }
  });

  // Vite middleware setup for Development/Production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start background email queue worker (removed mail queue)

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
