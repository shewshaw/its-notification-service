import { MongoClient, Db } from 'mongodb';

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'notifications_db';

let client: MongoClient;
let db: Db;

export async function initMongo() {
  client = new MongoClient(MONGO);
  await client.connect();
  db = client.db(DB_NAME);
  // ensure indexes
  const coll = db.collection('notifications');
  await coll.createIndex({ correlationId: 1 }, { unique: true, sparse: true });
  await coll.createIndex({ finalState: 1 });
  console.log('Connected to MongoDB', MONGO, 'DB', DB_NAME);
}

export function getDb() {
  if (!db) throw new Error('Mongo not initialized');
  return db;
}