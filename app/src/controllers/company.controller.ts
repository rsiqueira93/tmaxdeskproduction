import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.ts';
import { companyService } from '../services/company.service.ts';
import { categoryService } from '../services/category.service.ts';
import { auditService } from '../services/audit.service.ts';
import { eventService, AppEventType } from '../services/event.service.ts';
import { permissionService } from '../services/permission.service.ts';

function getRequestUser(req: any) {
  const email = req.headers['x-user-email'] || req.headers['X-User-Email'];
  const type = req.headers['x-user-type'] || req.headers['X-User-Type'];
  return {
    email: typeof email === 'string' ? email.toLowerCase().trim() : '',
    type: typeof type === 'string' ? type.trim() : ''
  };
}

export class CompanyController {
  /**
   * GET /api/companies - Get companies list
   */
  public async getCompanies(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const companiesList = await companyService.getCompanies();
      const categoriesList = await categoryService.getCategories();
      const relations = await companyService.getCompanyCategoryRelations();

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
      console.error('getCompanies failed:', err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * POST /api/companies - Create/Update company
   */
  public async createCompany(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, categories: allowedCats } = req.body as any;
      const user = req.user;
      
      if (!user) {
        res.status(401).json({ error: 'Usuário não identificado.' });
        return;
      }
      
      const result = await companyService.saveCompany(name);
      const company = result[0];

      if (company && Array.isArray(allowedCats)) {
        const dbCategories = await categoryService.getCategories();
        await companyService.deleteCompanyCategoryRelationsByCompany(company.id);
        await companyService.deleteLegacyCompanyCategories(company.name);

        for (const catName of allowedCats) {
          const catObj = dbCategories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
          if (catObj) {
            await companyService.saveCompanyCategoryRelation(company.id, catObj.id);
          }
          await companyService.saveLegacyCompanyCategory(company.name, catName);
        }
      }

      eventService.dispatch(AppEventType.CompanyCreated, user.email, { name, categories: allowedCats });
      res.json(company);
    } catch (err: any) {
      console.error('createCompany failed:', err);
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * DELETE /api/companies/:id - Delete company
   */
  public async deleteCompany(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = req.user;
      
      if (!user) {
        res.status(401).json({ error: 'Usuário não identificado.' });
        return;
      }

      // Check if user is admin or has permission to manage companies
      if (!permissionService.canManageAgents(user)) {
        await auditService.logEvent(user.email, 'DELETE_COMPANY_DENIED', false, { companyId: id }, undefined, user.type);
        res.status(403).json({ error: 'Você não tem permissão para excluir empresas.' });
        return;
      }

      const result = await companyService.deleteCompany(id);
      await auditService.logEvent(user.email, 'DELETE_COMPANY_SUCCESS', true, { id }, undefined, user.type);

      res.json({ success: true, deleted: result[0] });
    } catch (err: any) {
      console.error('deleteCompany failed:', err);
      res.status(500).json({ error: err.message });
    }
  }
}

export const companyController = new CompanyController();
