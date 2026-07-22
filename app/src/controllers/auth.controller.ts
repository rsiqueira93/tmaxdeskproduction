import { Request, Response } from 'express';
import { userService } from '../services/user.service.ts';
import { auditService } from '../services/audit.service.ts';
import { configService } from '../services/config.service.ts';
import { eventService, AppEventType } from '../services/event.service.ts';
import { emailService } from '../services/email.service.ts';
import { DbRepository } from '../repositories/db.repository.ts';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

export class AuthController {
  /**
   * Handle Client/Contact Login
   */
  public async login(req: Request, res: Response) {
    try {
      const { email, pass } = req.body;
      if (!email || !pass) {
        return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
      }

      const contactsList = await userService.getContacts();
      const user = contactsList.find((c) => c.email.toLowerCase() === email.toLowerCase().trim());

      if (user) {
        let isPassValid = false;
        
        // Match using passHash if present, otherwise fallback to plain password
        if (user.passHash) {
          isPassValid = await bcrypt.compare(pass, user.passHash);
        } else if (user.pass === pass) {
          isPassValid = true;
          // Lazy migration: create hash on the fly and save
          try {
            const hash = await bcrypt.hash(pass, 12);
            user.passHash = hash;
            await userService.saveContact(user);
          } catch (hashErr) {
            console.error('Lazy password hashing failed for user:', user.email, hashErr);
          }
        }

        if (isPassValid) {
          // Set Session
          if (req.session) {
            (req.session as any).user = {
              id: user.id,
              name: user.name,
              email: user.email,
              company: user.company,
              avatar: user.avatar,
              type: 'user',
            };
          }

          await auditService.logEvent(user.email, 'LOGIN_CLIENT', true, { id: user.id }, String(user.id), 'user');
          return res.json({
            success: true,
            user: { id: user.id, name: user.name, email: user.email, company: user.company, avatar: user.avatar }
          });
        }
      }

      await auditService.logEvent(email, 'LOGIN_CLIENT', false, { error: 'Credenciais inválidas' }, undefined, 'user');
      return res.status(401).json({ success: false, error: 'E-mail ou senha inválidos.' });
    } catch (err: any) {
      console.error('Auth login failed:', err);
      return res.status(500).json({ error: err.message || 'Erro interno no servidor durante o login.' });
    }
  }

  /**
   * Handle Agent/Admin Login
   */
  public async adminLogin(req: Request, res: Response) {
    try {
      const { email, pass } = req.body;
      if (!email || !pass) {
        return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
      }

      const agentsList = await userService.getAgents();
      const agent = agentsList.find((a) => a.email.toLowerCase() === email.toLowerCase().trim());

      if (agent) {
        if (!agent.active) {
          await auditService.logEvent(email, 'LOGIN_AGENT_DISABLED', false, { id: agent.id }, String(agent.id), 'agent');
          return res.status(403).json({ success: false, error: 'Sua conta de agente está desabilitada.' });
        }

        let isPassValid = false;

        // Match using passHash if present, otherwise fallback to plain password
        if (agent.passHash) {
          isPassValid = await bcrypt.compare(pass, agent.passHash);
        } else if (agent.pass === pass) {
          isPassValid = true;
          // Lazy migration: create hash on the fly and save
          try {
            const hash = await bcrypt.hash(pass, 12);
            agent.passHash = hash;
            await userService.saveAgent(agent);
          } catch (hashErr) {
            console.error('Lazy password hashing failed for agent:', agent.email, hashErr);
          }
        }

        if (isPassValid) {
          // Set Session
          if (req.session) {
            (req.session as any).user = {
              id: agent.id,
              name: agent.name,
              email: agent.email,
              role: agent.role,
              group: agent.group,
              avatar: agent.avatar,
              type: 'admin',
              companiesPermitted: agent.companiesPermitted,
            };
          }

          await auditService.logEvent(agent.email, 'LOGIN_AGENT', true, { id: agent.id, role: agent.role }, String(agent.id), 'agent');
          return res.json({
            success: true,
            agent: { id: agent.id, name: agent.name, email: agent.email, role: agent.role, group: agent.group, avatar: agent.avatar }
          });
        }
      }

      await auditService.logEvent(email, 'LOGIN_AGENT', false, { error: 'Credenciais inválidas' }, undefined, 'agent');
      return res.status(401).json({ success: false, error: 'E-mail ou senha inválidos.' });
    } catch (err: any) {
      console.error('Agent login failed:', err);
      return res.status(500).json({ error: err.message || 'Erro interno no servidor durante o login de agente.' });
    }
  }

  /**
   * Handle Logout
   */
  public logout(req: Request, res: Response) {
    const userEmail = (req.session as any)?.user?.email || 'unknown';
    const userId = (req.session as any)?.user?.id;
    const userType = (req.session as any)?.user?.type || 'unknown';

    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('Error destroying session:', err);
          return res.status(500).json({ error: 'Erro ao encerrar a sessão.' });
        }
        res.clearCookie('sid');
        const isAuto = req.body?.reason === 'Logout automático por inatividade';
        const action = isAuto ? 'Logout automático por inatividade' : 'LOGOUT';
        auditService.logEvent(userEmail, action, true, {}, String(userId), userType);
        return res.json({ success: true, message: 'Logout efetuado com sucesso.' });
      });
    } else {
      res.clearCookie('sid');
      return res.json({ success: true, message: 'Logout efetuado com sucesso.' });
    }
  }

  /**
   * Admin resets user/agent password and sends email
   */
  public async adminResetPassword(req: Request, res: Response) {
    try {
      const { email, newPassword } = req.body;
      if (!email || !newPassword) {
        return res.status(400).json({ error: 'E-mail e nova senha são obrigatórios.' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres.' });
      }

      // Check contacts first
      const contactsList = await userService.getContacts();
      const contact = contactsList.find((c) => c.email.toLowerCase() === email.toLowerCase().trim());

      // Check agents next
      const agentsList = await userService.getAgents();
      const agent = agentsList.find((a) => a.email.toLowerCase() === email.toLowerCase().trim());

      if (!contact && !agent) {
        return res.status(404).json({ error: 'Nenhum usuário ou analista encontrado com este e-mail.' });
      }

      const type = contact ? 'contact' : 'agent';
      const name = contact ? contact.name : agent!.name;

      // Hash password using bcrypt
      const hash = await bcrypt.hash(newPassword, 12);

      const repo = new DbRepository();

      if (contact) {
        contact.pass = '***'; // Do not use plain text password in the database
        contact.passHash = hash;
        await repo.saveContact(contact);
      } else if (agent) {
        agent.pass = '***'; // Do not use plain text password in the database
        agent.passHash = hash;
        await repo.saveAgent(agent);
      }

      // Construct portal access link
      const portalUrl = `${req.protocol}://${req.get('host')}/`;

      // Subject & Body Text
      const subject = 'Sua senha foi redefinida - Tmax Desk';
      const bodyText = `Olá ${name},\n\nSua senha foi redefinida por um administrador.\n\nUtilize os dados abaixo para acessar o portal.\n\nLink do portal: ${portalUrl}\n\nLogin: ${email}\n\nNova senha: ${newPassword}\n\nCaso deseje, você poderá alterar essa senha posteriormente acessando seu perfil.\n\nAtenciosamente,\nTmax Desk`;

      // Get admin email configuration
      const settings = await repo.getNotifSettings().catch(() => null);
      const adminEmail = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';

      // Send the email
      await emailService.sendCustomEmail(email, subject, bodyText, adminEmail);

      // Audit log
      await auditService.logEvent(email, 'ADMIN_RESET_PASSWORD', true, { updatedType: type }, undefined, 'system');

      return res.json({ success: true, message: 'Senha redefinida e e-mail enviado com sucesso.' });
    } catch (err: any) {
      console.error('Admin reset password failed:', err);
      return res.status(500).json({ error: err.message || 'Erro ao redefinir a senha do usuário.' });
    }
  }
}

export const authController = new AuthController();
