import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export class StatisticsService {
  /**
   * Generates SLA and performance statistics
   */
  public async getPerformanceStats() {
    const tickets = await repo.getTickets();
    const resolved = tickets.filter(t => t.resolved || t.status === 'resolved');
    
    let totalResolveTimeMs = 0;
    let resolvedCount = 0;

    for (const t of resolved) {
      if (t.resolved && t.createdAt) {
        const diff = t.resolved.getTime() - t.createdAt.getTime();
        if (diff > 0) {
          totalResolveTimeMs += diff;
          resolvedCount++;
        }
      }
    }

    const averageResolveTimeHours = resolvedCount > 0 
      ? parseFloat((totalResolveTimeMs / (1000 * 60 * 60) / resolvedCount).toFixed(2))
      : 0;

    return {
      averageResolveTimeHours,
      resolvedCount,
      totalTicketsCount: tickets.length,
    };
  }

  /**
   * Group and count tickets by priority
   */
  public async getTicketsByPriority() {
    const tickets = await repo.getTickets();
    const stats: Record<string, number> = { alta: 0, media: 0, baixa: 0 };
    
    for (const t of tickets) {
      const prio = (t.prio || 'baixa').toLowerCase();
      if (prio in stats) {
        stats[prio]++;
      } else {
        stats[prio] = (stats[prio] || 0) + 1;
      }
    }
    return stats;
  }
}

export const statisticsService = new StatisticsService();
