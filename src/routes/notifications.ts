import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { validateRequestBody, maskDestination } from '../utils/validation';
import { NotificationsService } from '../services/notifications';

const router = Router();
const notificationsService = new NotificationsService();

router.post('/publish', async (req, res) => {
    try {
        validateRequestBody(req.body);
        const {
            channel, destination, message, templateId, templateVariables, callingSource, correlationId
        } = req.body;
        if (correlationId) {
            const existing = await notificationsService.findByCorrelationId(correlationId);
            if (existing) {
              return res.status(200).json({
                notificationId: existing.notificationId,
                correlationId,
                status: existing.finalState || 'accepted'
              });
            }
        }

        const notificationId = uuidv4();
        const now = new Date();
        const item = {
        notificationId,
        correlationId: correlationId || uuidv4(),
        timeReceived: now,
        channel,
        destination,
        destinationMasked: maskDestination(destination, channel),
        callingSource,
        payloadRef: { message, templateId, templateVariables },
        finalState: 'accepted',
        attempts: [],
        retryCount: 0,
        nextRetryAt: null
        };
    
        await notificationsService.createNotification(item);
        // enqueue (create job)
        await notificationsService.enqueueNotification(item.notificationId);
    
        return res.status(201).json({ notificationId, correlationId: item.correlationId, status: 'accepted' });
    } catch (err: any) {
        if (err.status && err.message) return res.status(err.status).json({ error: err.message });
        console.error('POST /notifications/publish error', err);
        return res.status(500).json({ error: 'internal_error' });
    }
});

router.get('/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const item = await notificationsService.getNotification(id);
      if (!item) return res.status(404).json({ error: 'not_found' });
      // hide full destination in response (return masked)
      item.destination = item.destinationMasked;
      return res.json(item);
    } catch (err) {
      console.error('GET /notifications/:id', err);
      return res.status(500).json({ error: 'internal_error' });
    }
});

export default router;