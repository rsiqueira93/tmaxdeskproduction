import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export interface DashboardKPIs {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  unassignedTickets: number;
}

export class DashboardService {
  /**
   * Calculates high-level dashboard KPIs based on active tickets
   */
  public async getDashboardKPIs(): Promise<DashboardKPIs> {
    const tickets = await repo.getTickets();
    const totalTickets = tickets.length;
    
    let openTickets = 0;
    let inProgressTickets = 0;
    let resolvedTickets = 0;
    let closedTickets = 0;
    let unassignedTickets = 0;

    for (const t of tickets) {
      if (!t.agentId) {
        unassignedTickets++;
      }
      
      switch (t.status) {
        case 'open':
        case 'aberto':
          openTickets++;
          break;
        case 'progress':
        case 'em andamento':
          inProgressTickets++;
          break;
        case 'resolved':
        case 'resolvido':
          resolvedTickets++;
          break;
        case 'closed':
        case 'fechado':
          closedTickets++;
          break;
      }
    }

    return {
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      unassignedTickets,
    };
  }

  /**
   * Retrieves brand branding configuration
   */
  public async getBrandConfig() {
    return repo.getBrand();
  }

  /**
   * Saves brand branding configuration
   */
  public async saveBrandConfig(data: any) {
    return repo.saveBrand(data);
  }

  /**
   * Retrieves notification preferences
   */
  public async getNotificationSettings() {
    return repo.getNotifSettings();
  }

  /**
   * Saves notification preferences
   */
  public async saveNotificationSettings(data: any) {
    return repo.saveNotifSettings(data);
  }
}

export const dashboardService = new DashboardService();
