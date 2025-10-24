import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

import { initMongo } from './services/mongo';
import notificationsRouter from './routes/notifications';
import { startWorker } from './worker/worker';

dotenv.config();

const app = express();
app.use(bodyParser.json({ limit: '20kb' }));

app.get('/healthcheck', (req, res) => {
    res.status(200).json({ message: 'OK' });
});

app.use('/notifications', notificationsRouter);

const PORT = process.env.PORT || 3000;

async function start() {
    await initMongo();
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
    
    // start worker
    startWorker().catch(err => {
        console.error('Worker failed to start', err);
        process.exit(1);
    });
  }
  
start().catch(err => {
    console.error('Failed to start', err);
    process.exit(1);
});