import { Router } from 'express';
import { authenticate } from '@/middlewares/auth';
import { validate } from '@/middlewares/validate';
import { z } from 'zod';
import AccountController from '@/controllers/AccountController';

const router = Router();

const createAccountSchema = z.object({
  type: z.enum(['savings', 'current']),
  branchCode: z.string().min(4).max(20),
  ifscCode: z.string().min(8).max(20),
});

router.post('/', authenticate, validate(createAccountSchema), AccountController.createAccount);
router.get('/', authenticate, AccountController.getAccounts);
router.get('/:id', authenticate, AccountController.getAccount);
router.get('/number/:accountNumber', authenticate, AccountController.getAccountByNumber);
router.post('/:id/freeze', authenticate, AccountController.freezeAccount);
router.post('/:id/unfreeze', authenticate, AccountController.unfreezeAccount);
router.get('/:id/statement', authenticate, AccountController.getStatement);
router.get('/:id/statement/download', authenticate, AccountController.downloadStatementPdf);

export default router;
