import { pgTable, text, boolean, timestamp, uuid, integer, serial, index, json } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. Companies Table
export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Departments Table
export const departments = pgTable('departments', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Contacts (Clients) Table
export const contacts = pgTable('contacts', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  title: text('title'),
  company: text('company'),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  pass: text('pass').notNull(),
  passHash: text('pass_hash'),
  color: text('color'),
  avatar: text('avatar'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Agents Table (Technicians / Admins)
export const agents = pgTable('agents', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  pass: text('pass').notNull(),
  passHash: text('pass_hash'),
  role: text('role').notNull(), // 'admin' or 'agent'
  group: text('group'),
  company: text('company'),
  companiesPermitted: text('companies_permitted'),
  lastSeen: text('last_seen'),
  color: text('color'),
  avatar: text('avatar'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. Groups Table
export const groups = pgTable('groups', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 6. Categories Table
export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. Categories by Company Table
export const categoriesByCompany = pgTable('categories_by_company', {
  id: uuid('id').defaultRandom().primaryKey(),
  company: text('company').notNull(),
  category: text('category').notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7.5 Company Categories Table (Relational structure)
export const companyCategories = pgTable('company_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Tickets Table
export const tickets = pgTable('tickets', {
  id: serial('id').primaryKey(), // Auto-incrementing human-readable ID
  contactId: uuid('contact_id').references(() => contacts.id).notNull(),
  title: text('title').notNull(),
  cat: text('cat'),
  prio: text('prio').notNull(), // 'baixa', 'media', 'alta', 'urgente'
  desc: text('desc'),
  attachmentName: text('attachment_name'),
  attachmentSize: text('attachment_size'),
  attachmentData: text('attachment_data'), // base64 representation of small attachment
  status: text('status').notNull(), // 'open', 'progress', 'resolved', 'closed'
  agentId: uuid('agent_id').references(() => agents.id),
  group: text('group'),
  origin: text('origin').default('Portal').notNull(),
  closed: timestamp('closed'),
  resolved: timestamp('resolved'),
  firstResponseDeadline: timestamp('first_response_deadline'),
  resolutionDeadline: timestamp('resolution_deadline'),
  firstRepliedAt: timestamp('first_replied_at'),
  slaFirstResponseStatus: text('sla_first_response_status').default('pending').notNull(), // 'pending', 'met', 'violated'
  slaResolutionStatus: text('sla_resolution_status').default('pending').notNull(), // 'pending', 'met', 'violated'
  slaPaused: boolean('sla_paused').default(false).notNull(),
  slaPausedAt: timestamp('sla_paused_at'),
  slaFirstResponseAlertSent: boolean('sla_first_response_alert_sent').default(false).notNull(),
  slaResolutionAlertSent: boolean('sla_resolution_alert_sent').default(false).notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
  return {
    statusIdx: index('tickets_status_idx').on(table.status),
    contactIdIdx: index('tickets_contact_id_idx').on(table.contactId),
    agentIdIdx: index('tickets_agent_id_idx').on(table.agentId),
    createdAtIdx: index('tickets_created_at_idx').on(table.createdAt),
  };
});

// 9. Ticket Replies Table
export const replies = pgTable('replies', {
  id: uuid('id').defaultRandom().primaryKey(),
  ticketId: integer('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  author: text('author').notNull(),
  role: text('role').notNull(), // 'user' or 'agent'
  text: text('text').notNull(),
  date: timestamp('date').defaultNow().notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 9.5. Ticket Attachments Table
export const ticketAttachments = pgTable('ticket_attachments', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  nomeOriginal: text('nome_original').notNull(),
  nomeArquivo: text('nome_arquivo').notNull(),
  extensao: text('extensao').notNull(),
  mimeType: text('mime_type').notNull(),
  tamanho: integer('tamanho').notNull(),
  caminhoArquivo: text('caminho_arquivo').notNull(),
  dataUpload: timestamp('data_upload').defaultNow().notNull(),
  usuarioUpload: text('usuario_upload').notNull(),
});

// 10. Brand Configuration Table
export const brand = pgTable('brand', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name'),
  initials: text('initials'),
  color: text('color'),
  phone: text('phone'),
  image: text('image'),
  portalName: text('portal_name'),
  portalInitials: text('portal_initials'),
  portalColor: text('portal_color'),
  portalImage: text('portal_image'),
  loginName: text('login_name'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 11. Custom Ticket Fields Table
export const ticketFields = pgTable('ticket_fields', {
  id: uuid('id').defaultRandom().primaryKey(),
  fieldId: text('field_id').notNull().unique(),
  label: text('label').notNull(),
  labelClient: text('label_client'),
  type: text('type').notNull(), // 'text', 'textarea', 'dropdown', 'system'
  default: boolean('default').default(false).notNull(),
  visible: boolean('visible').default(true).notNull(),
  agentReq: boolean('agent_req').default(false).notNull(),
  agentClose: boolean('agent_close').default(false).notNull(),
  clientSee: boolean('client_see').default(true).notNull(),
  clientEdit: boolean('client_edit').default(true).notNull(),
  clientReq: boolean('client_req').default(false).notNull(),
  options: text('options'), // serialized JSON array
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Notification Settings Table
export const notifSettings = pgTable('notif_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  evtCreated: boolean('evt_created').default(true).notNull(),
  evtReply: boolean('evt_reply').default(true).notNull(),
  evtClosed: boolean('evt_closed').default(true).notNull(),
  adminEmail: text('admin_email'),
  tplCreatedSubject: text('tpl_created_subject'),
  tplCreatedBody: text('tpl_created_body'),
  tplReplySubject: text('tpl_reply_subject'),
  tplReplyBody: text('tpl_reply_body'),
  tplResolvedSubject: text('tpl_resolved_subject'),
  tplResolvedBody: text('tpl_resolved_body'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relationships
export const departmentsRelations = relations(departments, ({ one }) => ({
  company: one(companies, {
    fields: [departments.companyId],
    references: [companies.id],
  }),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  contact: one(contacts, {
    fields: [tickets.contactId],
    references: [contacts.id],
  }),
  agent: one(agents, {
    fields: [tickets.agentId],
    references: [agents.id],
  }),
  replies: many(replies),
}));

export const repliesRelations = relations(replies, ({ one }) => ({
  ticket: one(tickets, {
    fields: [replies.ticketId],
    references: [tickets.id],
  }),
}));

// Session storage for connect-pg-simple
export const session = pgTable('session', {
  sid: text('sid').primaryKey(),
  sess: json('sess').notNull(),
  expire: timestamp('expire', { precision: 6 }).notNull()
}, (table) => {
  return {
    expireIdx: index('IDX_session_expire').on(table.expire)
  };
});

// Password Reset Tokens
export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. SLA Configurations Table
export const slas = pgTable('slas', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }), // null means global default SLA
  prio: text('prio').notNull(), // 'baixa', 'media', 'alta', 'urgente'
  firstResponseTime: integer('first_response_time').notNull(), // in minutes
  resolutionTime: integer('resolution_time').notNull(), // in minutes
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
  return {
    companyPrioIdx: index('slas_company_prio_idx').on(table.companyId, table.prio),
  };
});

// 14. Audit Logs Table
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  responsibleUser: text('responsible_user').notNull(),
  action: text('action').notNull(),
  affectedRecord: text('affected_record'),
  previousValue: text('previous_value'),
  newValue: text('new_value'),
  ip: text('ip'),
  browser: text('browser'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. Ticket Events Table
export const ticketEvents = pgTable('ticket_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  ticketId: integer('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  eventType: text('event_type').notNull(),
  actorName: text('actor_name').notNull(),
  description: text('description').notNull(),
  previousValue: text('previous_value'),
  newValue: text('new_value'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => {
  return {
    ticketIdIdx: index('ticket_events_ticket_id_idx').on(table.ticketId),
  };
});

// 16. Mail Queue Table (removed)


// 17. Notifications Table
export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull(), // can be user/agent email
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').default(false).notNull(),
  link: text('link'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 19. Templates Table
export const templates = pgTable('templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 20. Ticket Relationships Table
export const ticketRelationships = pgTable('ticket_relationships', {
  id: uuid('id').defaultRandom().primaryKey(),
  sourceTicketId: integer('source_ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  targetTicketId: integer('target_ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').default('relacionado').notNull(), // 'depende', 'bloqueia', 'relacionado'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 21. Ticket Approvals Table
export const ticketApprovals = pgTable('ticket_approvals', {
  id: uuid('id').defaultRandom().primaryKey(),
  ticketId: integer('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }).notNull(),
  approverEmail: text('approver_email').notNull(),
  status: text('status').default('pending').notNull(), // 'pending', 'approved', 'rejected'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  processedAt: timestamp('processed_at'),
});

// 22. Articles (Knowledge Base) Table
export const articles = pgTable('articles', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  category: text('category'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 23. User Sessions Table
export const userSessions = pgTable('user_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  sid: text('sid').notNull().unique(), // maps to connect-pg-simple sid
  email: text('email').notNull(),
  userType: text('user_type').notNull(), // 'contact' or 'agent'
  ip: text('ip'),
  browser: text('browser'),
  os: text('os'),
  city: text('city'),
  lastAccess: timestamp('last_access').defaultNow().notNull(),
  active: boolean('active').default(true).notNull(),
});

