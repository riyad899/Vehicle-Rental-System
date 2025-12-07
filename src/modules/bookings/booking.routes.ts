import { Router } from 'express';
import { BookingController } from './booking.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();
const bookingController = new BookingController();

router.post('/', authenticate, bookingController.createBooking);
router.get('/', authenticate, bookingController.getAllBookings);
router.put('/:bookingId', authenticate, bookingController.updateBooking);

export default router;
