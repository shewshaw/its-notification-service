# System Architecture

## High-Level Architecture

```
                    ┌─────────────────────────────────────────────────┐
                    │                 Client Request                 │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              Express.js API Server              │
                    │  • Input Validation                            │
                    │  • Data Masking                               │
                    │  • Request Routing                            │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │                MongoDB Database                 │
                    │  • Notifications Collection                   │
                    │  • Jobs Collection                            │
                    │  • Audit Trail Storage                       │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              Background Worker                  │
                    │  • Job Processing                             │
                    │  • Provider Integration                       │
                    │  • Error Handling & Retry Logic               │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              External Providers                 │
                    │  • SendGrid (Email)                           │
                    │  • Twilio (SMS)                               │
                    │  • Mock Providers (Development)               │
                    └─────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │───►│   API       │───►│  Database   │───►│   Worker    │
│  Request    │    │  Server     │    │  Storage    │    │  Process    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │                   │
       │                   │                   │                   │
       ▼                   ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Response   │◄───│  Validation │◄───│  Job Queue  │◄───│  Provider    │
│  & Status   │    │  & Masking  │    │  Creation   │    │  Integration│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

## Component Interaction

```
                    ┌─────────────────────────────────────────────────┐
                    │                 API Layer                       │
                    │  • POST /notifications/publish                 │
                    │  • GET /notifications/:id                       │
                    │  • Input validation & sanitization             │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │               Service Layer                     │
                    │  • NotificationService                         │
                    │  • Job management                              │
                    │  • Database operations                         │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │               Worker Layer                      │
                    │  • Background job processing                   │
                    │  • Provider integration                       │
                    │  • Retry logic & error handling                │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              Provider Layer                     │
                    │  • SendGrid (Email)                           │
                    │  • Twilio (SMS)                               │
                    │  • Mock providers for development             │
                    └─────────────────────────────────────────────────┘
```

## Database Schema

```
┌─────────────────────────────────────────────────────────────────┐
│                    Notifications Collection                    │
├─────────────────────────────────────────────────────────────────┤
│  notificationId: string (Primary Key)                          │
│  correlationId: string (Client correlation)                    │
│  timeReceived: Date                                            │
│  channel: 'email' | 'sms'                                      │
│  destination: string (Original)                                │
│  destinationMasked: string (Privacy protected)                │
│  callingSource: string                                         │
│  payloadRef: { message, templateId, templateVariables }       │
│  finalState: 'accepted' | 'sent' | 'failed'                   │
│  attempts: Array<AttemptRecord>                                │
│  retryCount: number                                            │
│  nextRetryAt: Date?                                            │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                       Jobs Collection                          │
├─────────────────────────────────────────────────────────────────┤
│  notificationId: string (Foreign Key)                         │
│  state: 'pending' | 'processing' | 'done' | 'failed'          │
│  attempts: number                                              │
│  createdAt: Date                                               │
│  claimedAt: Date?                                              │
│  finishedAt: Date?                                             │
│  nextRetryAt: Date?                                            │
└─────────────────────────────────────────────────────────────────┘
```

## Error Handling Flow

```
                    ┌─────────────────────────────────────────────────┐
                    │              Error Classification              │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │            Transient Failures                   │
                    │  • Network timeouts                            │
                    │  • Provider rate limits                         │
                    │  • Temporary service unavailability            │
                    │  → Retry with exponential backoff              │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │            Permanent Failures                   │
                    │  • Invalid email addresses                     │
                    │  • Invalid phone numbers                       │
                    │  • Authentication failures                     │
                    │  • Max retries exceeded                        │
                    │  → Mark as failed, no retry                    │
                    └─────────────────────────────────────────────────┘
```

## Security Architecture

```
                    ┌─────────────────────────────────────────────────┐
                    │              Input Validation                   │
                    │  • Channel validation (email/sms only)         │
                    │  • Destination format validation               │
                    │  • Message length limits (4000 chars)          │
                    │  • Required field validation                  │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              Data Protection                   │
                    │  • Destination masking in logs                │
                    │  • Sensitive data not logged                   │
                    │  • Environment-based configuration            │
                    │  • Rate limiting (TODO)                    │
                    └─────────────────────────────────────────────────┘
```

## Deployment Architecture

### Local Development
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Express API   │    │  Worker Process │    │   MongoDB       │
│   Port 3000     │◄──►│  Background     │◄──►│   Port 27017    │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Production (AWS)
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Gateway   │    │   Lambda       │    │   RDS/DynamoDB │
│   + Lambda      │◄──►│   Functions     │◄──►│   + SQS         │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Monitoring & Observability

```
                    ┌─────────────────────────────────────────────────┐
                    │              Logging Layer                     │
                    │  • Structured logging with correlation IDs     │
                    │  • Error tracking with stack traces             │
                    │  • Performance metrics (processing time)        │
                    └─────────────────────┬───────────────────────────┘
                                         │
                                         ▼
                    ┌─────────────────────────────────────────────────┐
                    │              Metrics Layer                     │
                    │  • Notification volume by channel              │
                    │  • Success/failure rates                       │
                    │  • Retry attempt distribution                  │
                    │  • Processing latency                          │
                    └─────────────────────────────────────────────────┘
```
