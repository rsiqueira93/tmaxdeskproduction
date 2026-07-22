import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export class CategoryService {
  /**
   * Retrieves all categories from the repository
   */
  public async getCategories() {
    return repo.getCategories();
  }

  /**
   * Saves or inserts a category
   */
  public async saveCategory(name: string) {
    return repo.saveCategory(name);
  }

  /**
   * Deletes a category by its name
   */
  public async deleteCategoryByName(name: string) {
    return repo.deleteCategoryByName(name);
  }

  /**
   * Retrieves all support/assignment groups
   */
  public async getGroups() {
    return repo.getGroups();
  }

  /**
   * Saves or inserts a group
   */
  public async saveGroup(name: string) {
    return repo.saveGroup(name);
  }

  /**
   * Deletes a group by name
   */
  public async deleteGroupByName(name: string) {
    return repo.deleteGroupByName(name);
  }

  /**
   * Retrieves all ticket custom/standard field templates
   */
  public async getTicketFields() {
    return repo.getTicketFields();
  }

  /**
   * Updates custom ticket fields configuration order and settings
   */
  public async updateTicketFieldsOrder(fields: any[]) {
    return repo.updateTicketFieldsOrder(fields);
  }
}

export const categoryService = new CategoryService();
