import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import {
  cancelBookingHandler,
  getBookingByIdHandler,
  getUserBookingsHandler,
} from './booking.controller';

const router = Router();

router.use(authenticate);

router.get('/me', getUserBookingsHandler);
router.get('/:id', getBookingByIdHandler);
router.post('/:id/cancel', cancelBookingHandler);
router.delete('/:id', cancelBookingHandler);

export default router;
