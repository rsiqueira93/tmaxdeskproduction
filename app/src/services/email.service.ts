import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { DbRepository } from '../repositories/db.repository.ts';
import { db } from '../db/index.ts';
import { and, eq, lt } from 'drizzle-orm';

interface EmailResult {
  success: boolean;
  messageId?: string;
  previewUrl?: string;
  smtpType: 'custom' | 'ethereal';
  error?: string;
}

class EmailService {
  private customTransporter: nodemailer.Transporter | null = null;
  private etherealTransporter: nodemailer.Transporter | null = null;
  private etherealAccount: any = null;

  // Removed queueEmail and startQueueWorker methods since the mail_queue table is not in production.


  private async getTransporter(): Promise<{ transporter: nodemailer.Transporter; smtpType: 'custom' | 'ethereal'; from: string }> {
    // 1. Try Custom SMTP
    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || 'ticket.consultoria@tmax.com.br';

    if (host && port && user && pass) {
      // Re-create transporter dynamically so changes to environment variables are picked up immediately
      const transporter = nodemailer.createTransport({
        host,
        port: parseInt(port),
        secure: parseInt(port) === 465 || parseInt(port) === 993 || port === '465',
        auth: { user, pass },
        tls: {
          // Do not fail on invalid certificates (useful for some custom SMTP relays)
          rejectUnauthorized: false
        }
      });
      return { transporter, smtpType: 'custom', from };
    }

    // 2. Fallback to Ethereal Dynamic Account
    if (!this.etherealTransporter) {
      console.log('No SMTP config found. Creating temporary Ethereal test SMTP account...');
      try {
        this.etherealAccount = await nodemailer.createTestAccount();
        this.etherealTransporter = nodemailer.createTransport({
          host: this.etherealAccount.smtp.host,
          port: this.etherealAccount.smtp.port,
          secure: this.etherealAccount.smtp.secure,
          auth: {
            user: this.etherealAccount.user,
            pass: this.etherealAccount.pass,
          },
        });
        console.log(`Ethereal account created: user=${this.etherealAccount.user}`);
      } catch (err) {
        console.error('Failed to create Ethereal account, using mock direct send', err);
        // Minimal fallback transporter if everything fails
        this.etherealTransporter = nodemailer.createTransport({
          jsonTransport: true
        });
      }
    }

    const etherealFrom = 'no-reply@ethereal.email';
    return {
      transporter: this.etherealTransporter!,
      smtpType: this.etherealAccount ? 'ethereal' : 'custom', // if jsonTransport fallback is used
      from: etherealFrom,
    };
  }

  private formatHtmlBody(text: string): string {
    if (!text) return '';
    return text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => {
        const trimmed = line.trim();
        if (trimmed === '') {
          return '<p style="margin: 0; padding: 0; height: 12px; font-size: 12px; line-height: 12px;">&nbsp;</p>';
        }
        return `<p style="margin: 0 0 12px 0; font-size: 15px; color: #374151; line-height: 1.6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${line}</p>`;
      })
      .join('');
  }

  public replaceVariables(text: string, vars: Record<string, string>): string {
    let result = text || '';
    for (const [key, val] of Object.entries(vars)) {
      result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), val || '');
    }
    return result;
  }

  public async sendNotificationEmail(
    to: string,
    subject: string,
    bodyText: string,
    ticketDetails: any,
    customFrom?: string,
    bypassQueue: boolean = true
  ): Promise<EmailResult> {
    try {
      const { transporter, smtpType, from } = await this.getTransporter();
      const finalFrom = customFrom || from;

      const isAssignedEmail = subject.toLowerCase().includes('atribuído') || (ticketDetails && ticketDetails.statusLabel === 'Atribuído');

      if (isAssignedEmail && ticketDetails && ticketDetails.id) {
        const repo = new DbRepository();
        const ticketId = parseInt(ticketDetails.id);

        let fullTicket: any = null;
        let contactObj: any = null;
        let agentObj: any = null;

        try {
          const ticketsList = await repo.getTickets().catch(() => []);
          fullTicket = ticketsList.find((t: any) => t.id === ticketId);
          if (fullTicket) {
            if (fullTicket.contactId) {
              const contactsList = await repo.getContacts().catch(() => []);
              contactObj = contactsList.find((c: any) => c.id === fullTicket.contactId);
            }
            if (fullTicket.agentId) {
              const agentsList = await repo.getAgents().catch(() => []);
              agentObj = agentsList.find((a: any) => a.id === fullTicket.agentId);
            }
          }
        } catch (dbErr) {
          console.error('[EmailService] Error retrieving DB details for enriched email:', dbErr);
        }

        const requesterName = contactObj?.name || 'Não informado';
        const requesterEmail = contactObj?.email || 'Não informado';
        const requesterCompany = contactObj?.company || 'Não informada';
        
        let requesterRamal = '';
        let requesterTelefone = '';
        const rawPhone = (contactObj?.phone || '').trim();
        if (rawPhone) {
          const parts = rawPhone.split(/\s*(?:\/|ramal|ext|r\.|r:)\s*/i);
          if (parts.length > 1) {
            requesterTelefone = parts[0].trim();
            requesterRamal = parts[1].trim();
          } else {
            const onlyDigits = rawPhone.replace(/\D/g, '');
            if (rawPhone.toLowerCase().includes('ramal') || rawPhone.toLowerCase().includes('ext')) {
              requesterRamal = rawPhone;
            } else if (onlyDigits.length <= 5 && onlyDigits.length > 0) {
              requesterRamal = rawPhone;
            } else {
              requesterTelefone = rawPhone;
            }
          }
        }

        const ticketTitle = fullTicket?.title || ticketDetails.title || '';
        const ticketCat = fullTicket?.cat || ticketDetails.cat || 'Geral';
        const ticketStatus = fullTicket?.status || ticketDetails.status || 'open';
        const statusMap: Record<string, string> = {
          open: 'Aberto',
          progress: 'Em andamento',
          resolved: 'Resolvido',
          closed: 'Encerrado'
        };
        const ticketStatusLabel = statusMap[ticketStatus] || ticketStatus;

        const ticketPrio = fullTicket?.prio || ticketDetails.prio || 'baixa';
        const prioMap: Record<string, string> = {
          baixa: 'Baixa',
          media: 'Média',
          alta: 'Alta',
          urgente: 'Urgente'
        };
        const ticketPrioLabel = prioMap[ticketPrio] || ticketPrio;

        const ticketAgentName = agentObj?.name || 'Não atribuído';
        
        const createdDate = fullTicket?.createdAt ? new Date(fullTicket.createdAt) : (ticketDetails.created ? new Date(ticketDetails.created) : new Date());
        const updatedDate = fullTicket?.updatedAt ? new Date(fullTicket.updatedAt) : new Date();

        const ticketDesc = fullTicket?.desc || ticketDetails.desc || 'Sem descrição';

        let appUrl = process.env.APP_URL || 'http://localhost:3000';
        if (appUrl === 'MY_APP_URL') {
          appUrl = 'http://localhost:3000';
        }
        const normalizedAppUrl = appUrl.endsWith('/') ? appUrl : `${appUrl}/`;
        const ticketUrl = `${normalizedAppUrl}tickets/${ticketId}`;

        const attachments: any[] = [];
        const attachedFilesList: string[] = [];

        if (fullTicket?.attachmentName && fullTicket?.attachmentData) {
          try {
            const buffer = Buffer.from(fullTicket.attachmentData, 'base64');
            attachments.push({
              filename: fullTicket.attachmentName,
              content: buffer
            });
            attachedFilesList.push(`${fullTicket.attachmentName} (${fullTicket.attachmentSize || 'Desconhecido'})`);
          } catch (err) {
            console.error('[EmailService] Error processing legacy base64 attachment:', err);
          }
        }

        if (fullTicket?.id) {
          try {
            const tableAttachments = await repo.getAttachmentsByTicketId(fullTicket.id).catch(() => []);
            for (const att of tableAttachments) {
              const fullPath = path.join(process.cwd(), 'uploads', 'attachments', att.nomeArquivo);
              if (fs.existsSync(fullPath)) {
                const buffer = fs.readFileSync(fullPath);
                attachments.push({
                  filename: att.nomeOriginal,
                  content: buffer,
                  contentType: att.mimeType || undefined
                });
                
                const sizeKB = Math.round((att.tamanho || 0) / 1024);
                const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
                attachedFilesList.push(`${att.nomeOriginal} (${sizeStr})`);
              }
            }
          } catch (err) {
            console.error('[EmailService] Error processing table-based attachments:', err);
          }
        }

        const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f3f4f6;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #f3f4f6;
      padding: 30px 15px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
      border: 1px solid #e5e7eb;
    }
    .header {
      background-color: #1f3358;
      padding: 24px;
      text-align: center;
      border-bottom: 4px solid #f97316;
    }
    .header-logo {
      color: #ffffff;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.5px;
      text-decoration: none;
    }
    .content {
      padding: 24px;
    }
    .welcome-msg {
      font-size: 16px;
      color: #1f2937;
      margin-bottom: 24px;
      font-weight: 500;
      line-height: 1.5;
    }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      color: #4b5563;
      letter-spacing: 0.5px;
      margin-bottom: 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e5e7eb;
    }
    .info-card {
      background-color: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 16px;
      margin-bottom: 20px;
    }
    .info-table {
      width: 100%;
      border-collapse: collapse;
    }
    .info-table td {
      padding: 6px 0;
      font-size: 14px;
      vertical-align: top;
      line-height: 1.4;
    }
    .info-label {
      width: 150px;
      font-weight: 600;
      color: #4b5563;
    }
    .info-value {
      color: #1f2937;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .badge-status {
      background-color: #dbeafe;
      color: #1e40af;
    }
    .badge-prio-baixa { background-color: #f3f4f6; color: #374151; }
    .badge-prio-media { background-color: #fef3c7; color: #92400e; }
    .badge-prio-alta { background-color: #fee2e2; color: #991b1b; }
    .badge-prio-urgente { background-color: #fca5a5; color: #7f1d1d; }
    
    .description-box {
      background-color: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 14px;
      font-size: 14px;
      color: #374151;
      white-space: pre-wrap;
      word-break: break-word;
      line-height: 1.5;
    }
    .btn-container {
      text-align: center;
      margin: 28px 0 10px 0;
    }
    .btn {
      display: inline-block;
      background-color: #1f3358;
      color: #ffffff !important;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 15px;
      border-bottom: 3px solid #111d33;
    }
    .btn:hover {
      background-color: #2b4679;
    }
    .footer {
      background-color: #f9fafb;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
      border-top: 1px solid #e5e7eb;
      line-height: 1.6;
    }
    .footer a {
      color: #3b82f6;
      text-decoration: none;
    }
    .attachments-section {
      margin-top: 16px;
    }
    .attachment-badge {
      display: inline-block;
      background-color: #f3f4f6;
      border: 1px solid #d1d5db;
      border-radius: 4px;
      padding: 4px 8px;
      font-size: 12px;
      color: #374151;
      margin-right: 6px;
      margin-bottom: 6px;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <a href="${appUrl}" class="header-logo">Tmax Desk</a>
      </div>
      
      <div class="content">
        <div class="welcome-msg">
          Olá <strong>${ticketAgentName}</strong>,<br><br>
          O chamado <strong>#${ticketId} - "${ticketTitle}"</strong> foi atribuído a você.
        </div>

        <div class="section-title">Dados do Solicitante</div>
        <div class="info-card">
          <table class="info-table">
            <tr>
              <td class="info-label">Nome:</td>
              <td class="info-value"><strong>${requesterName}</strong></td>
            </tr>
            <tr>
              <td class="info-label">E-mail:</td>
              <td class="info-value">${requesterEmail}</td>
            </tr>
            <tr>
              <td class="info-label">Empresa:</td>
              <td class="info-value">${requesterCompany}</td>
            </tr>
            ${requesterRamal ? `
            <tr>
              <td class="info-label">Ramal:</td>
              <td class="info-value">${requesterRamal}</td>
            </tr>
            ` : ''}
            ${requesterTelefone ? `
            <tr>
              <td class="info-label">Telefone:</td>
              <td class="info-value">${requesterTelefone}</td>
            </tr>
            ` : ''}
          </table>
        </div>

        <div class="section-title">Dados do Chamado</div>
        <div class="info-card">
          <table class="info-table">
            <tr>
              <td class="info-label">Número:</td>
              <td class="info-value"><strong>#${ticketId}</strong></td>
            </tr>
            <tr>
              <td class="info-label">Assunto:</td>
              <td class="info-value">${ticketTitle}</td>
            </tr>
            <tr>
              <td class="info-label">Empresa:</td>
              <td class="info-value">${requesterCompany}</td>
            </tr>
            <tr>
              <td class="info-label">Categoria:</td>
              <td class="info-value">${ticketCat}</td>
            </tr>
            <tr>
              <td class="info-label">Status:</td>
              <td class="info-value">
                <span class="badge badge-status">${ticketStatusLabel}</span>
              </td>
            </tr>
            <tr>
              <td class="info-label">Criticidade:</td>
              <td class="info-value">
                <span class="badge badge-prio-${ticketPrio}">${ticketPrioLabel}</span>
              </td>
            </tr>
            <tr>
              <td class="info-label">Prioridade:</td>
              <td class="info-value">
                <span class="badge badge-prio-${ticketPrio}">${ticketPrioLabel}</span>
              </td>
            </tr>
            <tr>
              <td class="info-label">Agente responsável:</td>
              <td class="info-value"><strong>${ticketAgentName}</strong></td>
            </tr>
            <tr>
              <td class="info-label">Data de abertura:</td>
              <td class="info-value">${createdDate.toLocaleString('pt-BR')}</td>
            </tr>
            <tr>
              <td class="info-label">Última atualização:</td>
              <td class="info-value">${updatedDate.toLocaleString('pt-BR')}</td>
            </tr>
          </table>
        </div>

        <div class="section-title">Descrição</div>
        <div class="description-box">${ticketDesc}</div>

        ${attachedFilesList.length > 0 ? `
        <div class="section-title" style="margin-top: 20px;">Anexos (${attachedFilesList.length})</div>
        <div class="attachments-section">
          ${attachedFilesList.map(name => `<span class="attachment-badge">📎 ${name}</span>`).join('')}
        </div>
        ` : ''}

        <div class="btn-container">
          <a href="${ticketUrl}" class="btn" target="_blank">Acessar Chamado</a>
        </div>
      </div>

      <div class="footer">
        Este é um e-mail automático enviado pelo sistema de Help Desk da <a href="https://www.tmax.com.br/" target="_blank">Tmax Tecnologia</a>.<br>
        Por favor, não responda diretamente a este e-mail.
      </div>
    </div>
  </div>
</body>
</html>`;

        const textContent = `
==================================================
TMAX DESK - NOTIFICAÇÃO DE CHAMADO ATRIBUÍDO
==================================================

Olá ${ticketAgentName},

O chamado #${ticketId} - "${ticketTitle}" foi atribuído a você.

--------------------------------------------------
DADOS DO SOLICITANTE
--------------------------------------------------
Nome: ${requesterName}
Empresa: ${requesterCompany}
E-mail: ${requesterEmail}
${requesterRamal ? `Ramal: ${requesterRamal}\n` : ''}${requesterTelefone ? `Telefone: ${requesterTelefone}\n` : ''}
--------------------------------------------------
DADOS DO CHAMADO
--------------------------------------------------
Número: #${ticketId}
Assunto: ${ticketTitle}
Empresa: ${requesterCompany}
Categoria: ${ticketCat}
Status: ${ticketStatusLabel}
Criticidade: ${ticketPrioLabel}
Prioridade: ${ticketPrioLabel}
Agente responsável: ${ticketAgentName}
Data de abertura: ${createdDate.toLocaleString('pt-BR')}
Última atualização: ${updatedDate.toLocaleString('pt-BR')}

--------------------------------------------------
DESCRIÇÃO
--------------------------------------------------
${ticketDesc}

--------------------------------------------------
${attachedFilesList.length > 0 ? `ANEXOS:\n${attachedFilesList.map(f => `- ${f}`).join('\n')}\n\n` : ''}Para acessar o chamado, utilize o link abaixo:
${ticketUrl}

Atenciosamente,
Suporte Tmax Desk
https://www.tmax.com.br/
`.trim();

        const info = await transporter.sendMail({
          from: `"Suporte Tmax Desk" <${finalFrom}>`,
          to,
          subject,
          text: textContent,
          html: htmlContent,
          attachments: attachments
        });

        let previewUrl: string | undefined;
        if (smtpType === 'ethereal') {
          previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
        }

        return {
          success: true,
          messageId: info.messageId,
          previewUrl,
          smtpType,
        };
      } else {
        const htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${subject}</title>
          </head>
          <body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f5f7; margin: 0; padding: 0; -webkit-font-smoothing: antialiased;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f5f7; width: 100%; padding: 40px 20px;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border: 1px solid #e5e7eb; border-collapse: separate;">
                    <tr>
                      <td style="background-color: #1f3358; padding: 30px; text-align: center; border-bottom: 4px solid #f97316;">
                        <div style="color: #ffffff; font-size: 24px; font-weight: bold; letter-spacing: -0.5px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Tmax Desk</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 35px 30px; background-color: #ffffff;">
                        <div style="font-size: 15px; color: #374151; line-height: 1.6; margin-bottom: 25px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                          ${this.formatHtmlBody(bodyText)}
                        </div>
                        
                        ${ticketDetails ? `
                        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 25px; border-collapse: separate; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                          <tr>
                            <td colspan="2" style="font-size: 16px; font-weight: 700; color: #111827; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                              Detalhes do Chamado #${ticketDetails.id}
                            </td>
                          </tr>
                          <tr><td style="height: 15px;" colspan="2"></td></tr>
                          <tr>
                            <td style="width: 110px; font-weight: 600; color: #6b7280; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Assunto:</td>
                            <td style="color: #111827; font-size: 14px; font-weight: 600; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${ticketDetails.title}</td>
                          </tr>
                          <tr>
                            <td style="width: 110px; font-weight: 600; color: #6b7280; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Categoria:</td>
                            <td style="color: #111827; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${ticketDetails.cat || 'Geral'}</td>
                          </tr>
                          <tr>
                            <td style="width: 110px; font-weight: 600; color: #6b7280; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Status:</td>
                            <td style="padding-bottom: 8px; vertical-align: top;">
                              <span style="display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; text-transform: uppercase; background-color: #dbeafe; color: #1e40af; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                                ${ticketDetails.statusLabel || ticketDetails.status || 'Aberto'}
                              </span>
                            </td>
                          </tr>
                          ${ticketDetails.created ? `
                          <tr>
                            <td style="width: 110px; font-weight: 600; color: #6b7280; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Aberto em:</td>
                            <td style="color: #111827; font-size: 14px; padding-bottom: 8px; vertical-align: top; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${new Date(ticketDetails.created).toLocaleString('pt-BR')}</td>
                          </tr>
                          ` : ''}
                          ${ticketDetails.desc ? `
                          <tr>
                            <td colspan="2" style="padding-top: 10px; font-weight: 600; font-size: 14px; color: #4b5563; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Descrição:</td>
                          </tr>
                          <tr>
                            <td colspan="2" style="padding-top: 6px;">
                              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; font-size: 14px; color: #374151; white-space: pre-line; line-height: 1.5; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${ticketDetails.desc}</div>
                            </td>
                          </tr>
                          ` : ''}
                        </table>
                        ` : ''}
                      </td>
                    </tr>
                    <tr>
                      <td style="background-color: #f9fafb; padding: 25px 30px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.5;">
                        Este é um e-mail automático enviado pelo sistema de Help Desk da <a href="https://www.tmax.com.br/" style="color: #3b82f6; text-decoration: none;">Tmax Tecnologia</a>.<br>
                        Por favor, não responda diretamente a este e-mail.
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `;

        const info = await transporter.sendMail({
          from: `"Suporte Tmax Desk" <${finalFrom}>`,
          to,
          subject,
          html: htmlContent,
        });

        let previewUrl: string | undefined;
        if (smtpType === 'ethereal') {
          previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
        }

        return {
          success: true,
          messageId: info.messageId,
          previewUrl,
          smtpType,
        };
      }
    } catch (err: any) {
      console.error('Failed to send custom notification email:', err);
      return {
        success: false,
        smtpType: process.env.SMTP_HOST ? 'custom' : 'ethereal',
        error: err.message || String(err),
      };
    }
  }

  public async sendCustomEmail(
    to: string,
    subject: string,
    bodyText: string,
    customFrom?: string,
    bypassQueue: boolean = true
  ): Promise<EmailResult> {
    try {
      const { transporter, smtpType, from } = await this.getTransporter();
      const finalFrom = customFrom || from;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
        </head>
        <body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f5f7; margin: 0; padding: 0; -webkit-font-smoothing: antialiased;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f5f7; width: 100%; padding: 40px 20px;">
            <tr>
              <td align="center">
                <!-- Container -->
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border: 1px solid #e5e7eb; border-collapse: separate;">
                  <!-- Header -->
                  <tr>
                    <td style="background-color: #1f3358; padding: 30px; text-align: center; border-bottom: 4px solid #f97316;">
                      <div style="color: #ffffff; font-size: 24px; font-weight: bold; letter-spacing: -0.5px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">Tmax Desk</div>
                    </td>
                  </tr>
                  <!-- Content -->
                  <tr>
                    <td style="padding: 35px 30px; background-color: #ffffff;">
                      <div style="font-size: 15px; color: #374151; line-height: 1.6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
                        ${this.formatHtmlBody(bodyText)}
                      </div>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f9fafb; padding: 25px 30px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.5;">
                      Este é um e-mail de teste automático enviado pelo sistema Tmax Desk.<br>
                      Por favor, não responda diretamente a este e-mail.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;

      const info = await transporter.sendMail({
        from: `"Suporte Tmax Desk" <${finalFrom}>`,
        to,
        subject,
        html: htmlContent,
      });

      let previewUrl: string | undefined;
      if (smtpType === 'ethereal') {
        previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      }

      return {
        success: true,
        messageId: info.messageId,
        previewUrl,
        smtpType,
      };
    } catch (err: any) {
      console.error('Failed to send custom email:', err);
      return {
        success: false,
        smtpType: process.env.SMTP_HOST ? 'custom' : 'ethereal',
        error: err.message || String(err),
      };
    }
  }

  public async sendEmailWithAttachment(
    to: string,
    subject: string,
    bodyText: string,
    attachmentName: string,
    attachmentBuffer: Buffer,
    customFrom?: string,
    cc?: string,
    bcc?: string,
    bypassQueue: boolean = true
  ): Promise<EmailResult> {
    try {
      const { transporter, from } = await this.getTransporter();
      const finalFrom = customFrom || from;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; padding: 20px;">
          <h2 style="color: #1f3358;">Tmax Desk - Relatório Gerencial</h2>
          ${this.formatHtmlBody(bodyText)}
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 11px; color: #999;">Este e-mail foi disparado automaticamente pelo sistema Tmax Desk Enterprise.</p>
        </body>
        </html>
      `;

      const mailOptions: any = {
        from: finalFrom,
        to,
        subject,
        html: htmlContent,
        attachments: [
          {
            filename: attachmentName,
            content: attachmentBuffer
          }
        ]
      };

      if (cc) mailOptions.cc = cc;
      if (bcc) mailOptions.bcc = bcc;

      const info = await transporter.sendMail(mailOptions);
      console.log(`Email with attachment sent successfully to=${to}, messageId=${info.messageId}`);
      
      let testUrl: string | undefined;
      if (typeof nodemailer.getTestMessageUrl === 'function') {
        const url = nodemailer.getTestMessageUrl(info);
        if (url) testUrl = url;
      }

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: testUrl,
        smtpType: process.env.SMTP_HOST ? 'custom' : 'ethereal'
      };
    } catch (err: any) {
      console.error('Failed to send email with attachment:', err);
      return {
        success: false,
        smtpType: process.env.SMTP_HOST ? 'custom' : 'ethereal',
        error: err.message || 'Error occurred while sending email with attachment.'
      };
    }
  }

  public async sendTicketCreationEmail(ticket: any, contactEmail: string, contactName: string): Promise<EmailResult> {
    try {
      const repo = new DbRepository();
      const settings = await repo.getNotifSettings().catch(() => null);
      const adminEmail = settings?.adminEmail || 'ticket.consultoria@tmax.com.br';

      const rawSubject = settings?.tplCreatedSubject || 'Chamado #{ticket} recebido com sucesso!';
      const rawBody = settings?.tplCreatedBody || 'Olá {nome},\n\nSeu chamado #{ticket} foi registrado em nosso sistema.\n\n📅 Data de abertura: {data} às {hora}\n\n📝 Assunto: {assunto}\n\nEm breve nossa equipe entrará em contato.\n\nAtenciosamente,\n\nSuporte Técnico';

      const ticketDate = ticket.created ? new Date(ticket.created) : new Date();
      const vars = {
        nome: contactName,
        ticket: ticket.id.toString(),
        data: ticketDate.toLocaleDateString('pt-BR'),
        hora: ticketDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        assunto: ticket.title,
        resposta: '',
      };

      const parsedSubject = this.replaceVariables(rawSubject, vars);
      const parsedBody = this.replaceVariables(rawBody, vars);

      return this.sendNotificationEmail(
        contactEmail,
        parsedSubject,
        parsedBody,
        {
          id: ticket.id,
          title: ticket.title,
          cat: ticket.cat || 'Geral',
          status: ticket.status || 'open',
          statusLabel: 'Aberto',
          created: ticketDate.toISOString(),
          desc: ticket.desc || '',
        },
        adminEmail
      );
    } catch (err: any) {
      console.error('Failed to send ticket creation email:', err);
      return {
        success: false,
        smtpType: process.env.SMTP_HOST ? 'custom' : 'ethereal',
        error: err.message || String(err),
      };
    }
  }
}

export const emailService = new EmailService();
