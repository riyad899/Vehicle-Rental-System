import { Router } from 'express';
import { VehicleController } from './vehicle.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const vehicleController = new VehicleController();

router.post('/', authenticate, authorize('admin'), vehicleController.createVehicle);
router.get('/', vehicleController.getAllVehicles);
router.get('/:vehicleId', vehicleController.getVehicleById);
router.put('/:vehicleId', authenticate, authorize('admin'), vehicleController.updateVehicle);
router.delete('/:vehicleId', authenticate, authorize('admin'), vehicleController.deleteVehicle);

export default router;
