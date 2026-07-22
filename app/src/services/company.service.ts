import { DbRepository } from '../repositories/db.repository.ts';

const repo = new DbRepository();

export class CompanyService {
  /**
   * Retrieves all companies from the database
   */
  public async getCompanies() {
    return repo.getCompanies();
  }

  /**
   * Saves or registers a company name
   */
  public async saveCompany(name: string) {
    return repo.saveCompany(name);
  }

  /**
   * Deletes a company by its ID
   */
  public async deleteCompany(id: string) {
    return repo.deleteCompany(id);
  }

  /**
   * Retrieves company category relational records
   */
  public async getCompanyCategoryRelations() {
    return repo.getCompanyCategoriesRelations();
  }

  /**
   * Saves a relation between a company and a category
   */
  public async saveCompanyCategoryRelation(companyId: string, categoryId: string) {
    return repo.saveCompanyCategoryRelation(companyId, categoryId);
  }

  /**
   * Deletes company category relations by company ID
   */
  public async deleteCompanyCategoryRelationsByCompany(companyId: string) {
    return repo.deleteCompanyCategoryRelationsByCompany(companyId);
  }

  /**
   * Retrieves legacy categories by company list
   */
  public async getLegacyCategoriesByCompany() {
    return repo.getCategoriesByCompany();
  }

  /**
   * Saves legacy category-company relation
   */
  public async saveLegacyCompanyCategory(company: string, category: string) {
    return repo.saveCompanyCategory(company, category);
  }

  /**
   * Deletes legacy category-company relations
   */
  public async deleteLegacyCompanyCategories(company: string) {
    return repo.deleteCompanyCategories(company);
  }
}

export const companyService = new CompanyService();
