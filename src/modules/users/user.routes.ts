import { Router } from 'express';
import { UserController } from './user.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const userController = new UserController();

router.get('/', authenticate, authorize('admin'), userController.getAllUsers);
router.put('/:userId', authenticate, userController.updateUser);
router.delete('/:userId', authenticate, authorize('admin'), userController.deleteUser);

export default router;
