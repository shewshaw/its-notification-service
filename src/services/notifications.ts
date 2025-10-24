import { getDb } from './mongo';
import { ObjectId } from 'mongodb';

export class NotificationsService {
  private coll() {
    return getDb().collection('notifications');
  }

  async createNotification(item: any) {
    await this.coll().insertOne(item);
  }

  async findByCorrelationId(correlationId: string) {
    return this.coll().findOne({ correlationId });
  }

  async getNotification(notificationId: string) {
    return this.coll().findOne({ notificationId });
  }

  async enqueueNotification(notificationId: string) {
    const jobs = getDb().collection('jobs');
    await jobs.insertOne({ notificationId, state: 'pending', createdAt: new Date(), attempts: 0 });
  }

  async claimPendingJob() {
    const jobs = getDb().collection('jobs');
    const res = await jobs.findOneAndUpdate(
      { state: 'pending' },
      { $set: { state: 'processing', claimedAt: new Date() } }
    );
    return res.value;
  }

  async appendAttempt(notificationId: string, attempt: any, finalState?: string) {
    const update: any = {
      $push: { attempts: attempt },
      $inc: { retryCount: 1 }
    };
    if (finalState) update.$set = { finalState };
    await this.coll().updateOne({ notificationId }, update);
  }

  async markJobDone(jobId: any) {
    const jobs = getDb().collection('jobs');
    await jobs.updateOne({ _id: jobId._id }, { $set: { state: 'done', finishedAt: new Date() } });
    await this.coll().updateOne({ notificationId: jobId.notificationId }, { $set: { finalState: 'sent' } });
  }

  async markJobFailed(jobId: any) {
    const jobs = getDb().collection('jobs');
    await jobs.updateOne({ _id: jobId._id }, { $set: { state: 'failed', finishedAt: new Date() } });
    await this.coll().updateOne({ notificationId: jobId.notificationId }, { $set: { finalState: 'failed' } });
  }

  async requeueNotification(notificationId: string) {
    const jobs = getDb().collection('jobs');
    await jobs.updateOne(
      { notificationId },
      { 
        $inc: { attempts: 1 }, 
        $set: { 
          state: 'pending', 
          nextRetryAt: new Date(Date.now() + Math.pow(2, (await jobs.findOne({ notificationId }))?.attempts || 0) * 1000) 
        } 
      }
    );
  }
}
