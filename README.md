# Notification Service

A robust, scalable notification service for sending email and SMS notifications with comprehensive audit trails and error handling.

## Quick Start

```bash
# Install dependencies
npm install

# Start MongoDB (Docker)
docker-compose up -d

# Start the service with mock providers
npm run dev or npx ts-node src/server.ts

# Start worker in separate terminal
npm run worker:mock
```

## 📋 Features

- **Dual Channel Support**: Email and SMS notifications
- **Async Processing**: Background worker with retry logic
- **Audit Trail**: Complete notification lifecycle tracking
- **Error Handling**: Transient vs permanent failure classification
- **Security**: Input validation and data masking
- **Status Tracking**: Real-time notification status

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Express API   │    │  Worker Process │    │   MongoDB       │
│   Port 3000     │◄──►│  Background     │◄──►│   Port 27017    │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📡 API Endpoints

### Send Notification
```bash
POST /notifications/publish
Content-Type: application/json

{
  "channel": "email",
  "destination": "user@example.com",
  "message": "Hello World!",
  "callingSource": "web-app",
  "correlationId": "optional-client-id"
}
```

**Response:**
```json
{
  "notificationId": "uuid-here",
  "correlationId": "optional-client-id",
  "status": "accepted"
}
```

### Check Status
```bash
GET /notifications/{notificationId}
```

**Response:**
```json
{
  "notificationId": "uuid-here",
  "correlationId": "optional-client-id",
  "channel": "email",
  "destination": "j***@example.com",
  "finalState": "sent",
  "attempts": [...],
  "timeReceived": "2024-01-01T00:00:00Z"
}
```

## 🔧 Configuration

### Environment Variables
```bash
MOCK_PROVIDER=true          # Use mock providers (default: true)
MAX_ATTEMPTS=5              # Max retry attempts (default: 5)
MONGODB_URI=mongodb://localhost:27017/notifications_db
```

### Available Scripts
```bash
npm run dev          # Start server with mock providers
npm run worker:mock  # Start worker with mock providers
npm start           # Start server (no mock)
npm run worker      # Start worker (no mock)
```

## Security Features

- **Input Validation**: Channel, destination format, message length
- **Data Masking**: Sensitive information protection in logs
- **Rate Limiting**: Ready for implementation (TODO)
- **Error Handling**: Comprehensive error classification

## Data Model

### Notification Document
```typescript
{
  notificationId: string,        // Primary identifier
  correlationId: string,         // Client correlation
  timeReceived: Date,           // Audit timestamp
  channel: 'email' | 'sms',     // Delivery channel
  destination: string,           // Target address
  destinationMasked: string,     // Privacy-protected version
  callingSource: string,         // Client identifier
  payloadRef: {                  // Message content
    message?: string,
    templateId?: string,
    templateVariables?: object
  },
  finalState: 'accepted' | 'sent' | 'failed',
  attempts: Array<{              // Immutable attempt history
    attemptNumber: number,
    time: Date,
    provider: string,
    outcome: 'sent' | 'temporary_failure' | 'permanent_failure',
    providerCode?: string,
    providerMessage?: string
  }>
}
```

## Request Flow

```
1. POST /notifications/publish
   ├── Validate input
   ├── Mask destination
   ├── Store notification
   ├── Create job
   └── Return response

2. Worker Loop
   ├── Claim pending job
   ├── Get notification
   ├── Send via provider
   ├── Handle errors
   ├── Update status
   └── Retry if needed

3. GET /notifications/:id
   ├── Query notification
   ├── Mask sensitive data
   └── Return status
```

## Error Handling

### Transient Failures (Retry)
- Network timeouts
- Provider rate limits
- Temporary service unavailability

### Permanent Failures (No Retry)
- Invalid email addresses
- Invalid phone numbers
- Authentication failures
- Max retries exceeded

## Technology Stack

- **Backend**: Express.js + TypeScript
- **Database**: MongoDB
- **Queue**: MongoDB-based job queue
- **Providers**: SendGrid (email), Twilio (SMS) - Mocked
- **Deployment**: Docker + Docker Compose

## Production Readiness

### AWS Deployment Ready
- **API Gateway** + **Lambda** for serverless scaling
- **RDS/DynamoDB** for database
- **SQS** for message queuing
- **CloudWatch** for monitoring

### Monitoring
- Structured logging with correlation IDs
- Error tracking with stack traces
- Performance metrics (processing time)
- Success/failure rates

## Requirements Compliance

| Requirement | Status | Implementation |
|-------------|--------|----------------|
| Accept notifications | ✅ | POST /notifications/publish |
| Dual channels | ✅ | Email + SMS support |
| Required inputs | ✅ | destination, message, callingSource |
| Correlation ID | ✅ | Preserve or generate UUID |
| Provider routing | ✅ | SendGrid/Twilio (mocked) |
| Error handling | ✅ | Transient vs permanent classification |
| Audit trail | ✅ | Immutable attempt history |
| Status checking | ✅ | GET /notifications/:id |

## Quick Test

```bash
# Send a test notification
curl -X POST http://localhost:3000/notifications/publish \
  -H "Content-Type: application/json" \
  -d '{
    "channel": "email",
    "destination": "test@example.com",
    "message": "Hello from Notification Service!",
    "callingSource": "test-client"
  }'

# Check status (use notificationId from response)
curl http://localhost:3000/notifications/{notificationId}
```

---

**Built with using Express.js, TypeScript, and MongoDB**
