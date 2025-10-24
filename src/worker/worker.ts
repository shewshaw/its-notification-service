import { NotificationsService } from '../services/notifications';
import MockProvider from '../providers/mockProvider';

const notificationsService = new NotificationsService();
const MOCK = process.env.MOCK_PROVIDER === 'true' || true;
const MAX_ATTEMPTS = Number(process.env.MAX_ATTEMPTS || '5');

export async function startWorker() {
  console.log('Worker starting...');
  console.log(`Mock Provider: ${MOCK ? 'ENABLED' : 'DISABLED'}`);
  console.log(`Max Attempts: ${MAX_ATTEMPTS}`);
  const provider = new MockProvider();

  // simple polling loop
  while (true) {
    try {
      const job = await notificationsService.claimPendingJob();

      if (!job) {
        console.log('No pending jobs, waiting...');
        await sleep(1000);
        continue;
      }
      
      console.log(`Processing job: ${job.notificationId} (attempt ${(job.attempts || 0) + 1})`);
      
      const notification = await notificationsService.getNotification(job.notificationId);
      if (!notification) {
        console.warn(`No notification found for job ${job.notificationId}`);
        await notificationsService.markJobFailed(job);
        continue;
      }
      
      console.log(`Processing ${notification.channel} to ${notification.destinationMasked}`);

      // mark processing state on notification
      await notificationsService.appendAttempt(notification.notificationId, { attemptNumber: job.attempts || 0, time: new Date(), provider: 'worker', outcome: 'started', providerCode: null, providerMessage: null });

      try {
        let res;
        if (MOCK) {
          console.log(`Using mock provider for ${notification.channel}`);
          if (notification.channel === 'email') res = await provider.sendEmail(notification.destination, notification.payloadRef);
          else res = await provider.sendSms(notification.destination, notification.payloadRef);
        } else {
          console.log(`Using real provider for ${notification.channel}`);
          // TODO: integrate real provider adapters
          res = { success: true };
        }

        console.log(`Notification sent successfully: ${res.success ? 'SUCCESS' : 'FAILED'}`);
        if (res.code) console.log(`Provider Code: ${res.code}`);
        if (res.message) console.log(`Provider Message: ${res.message}`);

        const attempt = {
          attemptNumber: (job.attempts || 0) + 1,
          time: new Date(),
          provider: notification.channel === 'email' ? 'sendgrid' : 'twilio',
          outcome: res.success ? 'sent' : 'permanent_failure',
          providerCode: res.code || null,
          providerMessage: res.message || (res.success ? 'ok' : 'failed')
        };
        await notificationsService.appendAttempt(notification.notificationId, attempt, res.success ? 'sent' : 'failed');
        await notificationsService.markJobDone(job);
        console.log(`Job completed successfully: ${job.notificationId}`);
      } catch (err: any) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`Provider error for ${job.notificationId}:`, errorMessage);
        const attempt = {
          attemptNumber: (job.attempts || 0) + 1,
          time: new Date(),
          provider: notification.channel === 'email' ? 'sendgrid' : 'twilio',
          outcome: 'temporary_failure',
          providerCode: err.code || 'unknown',
          providerMessage: err.message || JSON.stringify(err)
        };
        await notificationsService.appendAttempt(notification.notificationId, attempt);

        if ((job.attempts || 0) + 1 >= MAX_ATTEMPTS) {
          console.log(`Max retries exceeded for ${job.notificationId}, marking as failed`);
          await notificationsService.appendAttempt(notification.notificationId, { attemptNumber: (job.attempts || 0) + 1, time: new Date(), provider: 'system', outcome: 'permanent_failure', providerCode: 'max_retries', providerMessage: 'Max retries exceeded' }, 'failed');
          await notificationsService.markJobFailed(job);
        } else {
          console.log(`Requeuing job ${job.notificationId} for retry (attempt ${(job.attempts || 0) + 1}/${MAX_ATTEMPTS})`);
          await notificationsService.requeueNotification(job.notificationId);
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Worker loop error:', errorMessage);
      console.log('Pausing worker for 2 seconds before retry...');
      await sleep(2000);
    }
  }
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
