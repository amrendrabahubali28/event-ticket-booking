import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/admin.middleware';
import {addSeatsHandler, createEventHandler, deleteEventHandler, getUpcomingEventsHandler, searchEventsHandler, updateEventHandler} from './event.controller';
import { bookEventHandler } from '../bookings/booking.controller';

const router = Router();

router.use(authenticate);

router.get('/', getUpcomingEventsHandler);
router.get('/search', searchEventsHandler);

router.post('/:id/book', bookEventHandler);
router.post('/:id/add-seats', requireAdmin, addSeatsHandler);
router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.patch('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);

export default router;