/**
 * PermissionService - Centralized authorization engine for Tmax Desk Enterprise.
 * 
 * Consolidates all access control rules, ensuring permissions are consistent
 * across the entire codebase. Handles Administrators, standard Agents with limited companies,
 * specialized users (Roberta / Liferson), and Contacts/Clients.
 */

export interface AppUser {
  id: string | number;
  name: string;
  email: string;
  type: 'admin' | 'user' | string; // admin: agent/admin, user: client
  role?: 'admin' | 'agent' | string;
  companiesPermitted?: string | null; // Comma separated allowed companies
  company?: string | null; // Company of the contact (if user)
}

class PermissionService {
  /**
   * Checks if an agent is Roberta or Liferson
   */
  public isSpecializedAgent(email: string): boolean {
    const lowerEmail = email.toLowerCase().trim();
    return lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
  }

  /**
   * Determine if a user is an Admin role (Agent with admin privilege)
   */
  public isAdminRole(user: AppUser): boolean {
    return user.type === 'admin' && user.role === 'admin' && !this.isSpecializedAgent(user.email);
  }

  /**
   * Check if user can access a specific company's records
   */
  public canAccessCompany(user: AppUser, companyName: string): boolean {
    if (!user || !companyName) return false;

    // Contact/Client can only access their own company
    if (user.type === 'user') {
      return user.company?.toLowerCase().trim() === companyName.toLowerCase().trim();
    }

    // Administrators have full access
    if (this.isAdminRole(user)) {
      return true;
    }

    const lowerCompany = companyName.toLowerCase().trim();

    // Roberta & Liferson are strictly limited to "Filtros Brasil"
    if (this.isSpecializedAgent(user.email)) {
      return lowerCompany === 'filtros brasil';
    }

    // Standard Agent with restricted list of companies
    if (user.companiesPermitted) {
      const allowed = user.companiesPermitted
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      return allowed.includes(lowerCompany);
    }

    // If standard agent has no permitted companies config, they cannot access any by default
    return false;
  }

  /**
   * Check if user can view a specific ticket
   */
  public canViewTicket(user: AppUser, ticket: any, ticketContactCompany: string): boolean {
    if (!user || !ticket) return false;

    // User/Client can only view tickets they requested/associated with
    if (user.type === 'user') {
      return ticket.contactId === user.id;
    }

    // Administrators can view all tickets
    if (this.isAdminRole(user)) {
      return true;
    }

    // Roberta & Liferson can ONLY see tickets of "Filtros Brasil" AND assigned to themselves
    if (this.isSpecializedAgent(user.email)) {
      const isFiltrosBrasil = ticketContactCompany?.toLowerCase().trim() === 'filtros brasil';
      const isAssignedToSelf = ticket.agent === user.id;
      return isFiltrosBrasil && isAssignedToSelf;
    }

    // Standard agent: must have access to the ticket's company
    return this.canAccessCompany(user, ticketContactCompany);
  }

  /**
   * Check if user can edit/update a ticket
   */
  public canEditTicket(user: AppUser, ticket: any, ticketContactCompany: string): boolean {
    // Standard edit follows view permissions
    return this.canViewTicket(user, ticket, ticketContactCompany);
  }

  /**
   * Check if user can delete a ticket
   */
  public canDeleteTicket(user: AppUser, ticket: any, ticketContactCompany: string): boolean {
    // Only administrators or the ticket assignee can delete tickets, under correct scope
    if (this.isAdminRole(user)) {
      return true;
    }
    return false; // General policy: Agents or clients cannot bulk delete/delete tickets
  }

  /**
   * Check if user can manage agents (add/edit/delete agents)
   */
  public canManageAgents(user: AppUser): boolean {
    return this.isAdminRole(user);
  }

  /**
   * Check if user can access central settings panel (SMTP, Brand etc.)
   */
  public canAccessSettings(user: AppUser): boolean {
    if (!user) return false;
    if (user.type !== 'admin') return false;

    // Direct blacklist from auditing criteria (Roberta/Liferson cannot access config settings)
    if (this.isSpecializedAgent(user.email)) {
      return false;
    }

    return user.role === 'admin';
  }

  /**
   * Check if user can view contacts
   */
  public canViewContacts(user: AppUser): boolean {
    return user.type === 'admin';
  }

  /**
   * Check if agent can assign/reassign tickets
   */
  public canAssignTicket(user: AppUser): boolean {
    // Admins and standard agents can assign/reassign
    return user.type === 'admin';
  }
}

export const permissionService = new PermissionService();
