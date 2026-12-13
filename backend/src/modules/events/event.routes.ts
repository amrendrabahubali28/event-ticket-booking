import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/admin.middleware';
import {createEventHandler,deleteEventHandler,getUpcomingEventsHandler,searchEventsHandler,updateEventHandler,} from './event.controller';

const router = Router();

router.use(authenticate);

router.get('/', getUpcomingEventsHandler);
router.get('/search', searchEventsHandler);

router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.patch('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);

export default router;