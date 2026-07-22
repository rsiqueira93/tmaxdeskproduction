import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export class UserService {
  /**
   * Checks if an agent's email belongs to specialized personnel (Roberta / Liferson)
   */
  public isSpecializedAgent(email: string): boolean {
    const lowerEmail = email.toLowerCase().trim();
    return lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
  }

  /**
   * Retrieves all agents from the repository
   */
  public async getAgents() {
    return repo.getAgents();
  }

  /**
   * Saves or updates an agent record
   */
  public async saveAgent(agent: any) {
    return repo.saveAgent(agent);
  }

  /**
   * Deletes an agent by their UUID/ID
   */
  public async deleteAgent(id: string) {
    return repo.deleteAgent(id);
  }

  /**
   * Retrieves all contacts from the repository
   */
  public async getContacts() {
    return repo.getContacts();
  }

  /**
   * Saves or updates a contact record
   */
  public async saveContact(contact: any) {
    return repo.saveContact(contact);
  }

  /**
   * Deletes a contact by their UUID/ID
   */
  public async deleteContact(id: string) {
    return repo.deleteContact(id);
  }
}

export const userService = new UserService();
