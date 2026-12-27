import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { chatConversationSchema, chatMessageSchema, chatReactionSchema } from '../validators/schemas.js';
import * as ctrl from '../controllers/chat.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/conversations', asyncHandler(ctrl.listConversations));
router.post('/conversations', validateBody(chatConversationSchema), asyncHandler(ctrl.getOrCreateConversation));
router.get('/conversations/:id/messages', asyncHandler(ctrl.listMessages));
router.post('/conversations/:id/messages', validateBody(chatMessageSchema), asyncHandler(ctrl.sendMessage));
router.post('/conversations/:id/read', asyncHandler(ctrl.markRead));
router.delete('/conversations/:id', asyncHandler(ctrl.deleteConversation));
router.post('/messages/:id/reactions', validateBody(chatReactionSchema), asyncHandler(ctrl.toggleReaction));
router.get('/unread-count', asyncHandler(ctrl.getUnreadCount));

export default router;