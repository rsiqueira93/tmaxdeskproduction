import { Router } from 'express';
import { companyController } from '../controllers/company.controller.ts';

const router = Router();

router.get('/', companyController.getCompanies);
router.post('/', companyController.createCompany);
router.delete('/:id', companyController.deleteCompany);

export default router;
export { router as companyRouter };
