# EventFlow

**Full-stack event management platform for attendee registration, QR-code ticketing, and real-time check-in.**

EventFlow simplifies event operations by combining attendee management, automated ticket delivery, reception workflows, and attendance tracking in a single application.

Built around practical event management workflows, the platform supports administrators, event organizers, and reception staff through dedicated, role-based interfaces.

## Live Demo

**[Launch EventFlow](https://events.varynskyi.com)**

EventFlow is deployed and accessible online through a custom domain with HTTPS.

Demo account credentials are available upon request.

## Key Features

### Event Management

- Create and manage events.
- Configure event details, locations, and schedules.
- Assign organizers and reception staff to specific events.
- Generate shareable public registration links.

### Attendee Management

- Add, edit, and delete attendee registrations.
- Search attendees by name or email.
- Paginated attendee lists with configurable page sizes.
- Unique registration numbers within each event.
- Duplicate email prevention within the same event.
- Resend QR-code tickets directly from the dashboard.

### Public Registration & Ticketing

- Dedicated public registration page for each event.
- Registration without an account.
- Automatically generated QR-code tickets.
- Email ticket delivery through Resend.

### Reception & Check-in

- Camera-based QR-code scanning.
- Manual attendee lookup and check-in.
- Event-specific ticket validation.
- Duplicate check-in prevention.
- Recent check-in activity.
- Searchable and sortable check-in history.
- CSV export of attendance records.

### Attendance Statistics

- Total registered attendees.
- Checked-in attendees.
- Expected attendees.
- Latest check-in activity.

### User Management

- Create and manage staff accounts.
- Assign role-based permissions.
- Assign users to specific events.
- Activate and deactivate accounts.
- Reset passwords.
- Delete non-administrator accounts.

## Screenshots

### Login

![EventFlow Login](docs/screenshots/login.png)

### Admin Dashboard

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Attendee Management

![Attendee Management](docs/screenshots/attendee-management.png)

### Attendance Statistics

![Attendance Statistics](docs/screenshots/event-statistics.png)

### User Management

![User Management](docs/screenshots/user-management.png)

### Public Registration

![Public Registration](docs/screenshots/public-registration.png)

### Reception Dashboard

![Reception Dashboard](docs/screenshots/reception.png)

### Check-in History

![Check-in History](docs/screenshots/check-in-history.png)

### Mobile Reception

<img src="docs/screenshots/mobile-reception.png" alt="Mobile Reception" width="350" />

## Technology Stack

| Layer              | Technologies                     |
| ------------------ | -------------------------------- |
| Frontend           | Next.js 16, React 19, TypeScript |
| Styling            | Tailwind CSS 4                   |
| Backend            | NestJS 12, TypeScript, REST API  |
| Database           | PostgreSQL 17                    |
| Data Access        | Prisma 8 RC, node-postgres       |
| Authentication     | JWT, JOSE, bcrypt                |
| QR Code Generation | node-qrcode                      |
| QR Code Scanning   | html5-qrcode                     |
| Email Delivery     | Resend                           |
| Testing            | Vitest, Supertest                |
| Infrastructure     | Docker, Docker Compose           |
| Cloud Hosting      | Railway                          |
| DNS & HTTPS        | Cloudflare, Railway              |
| Version Control    | Git, GitHub                      |

## Architecture

EventFlow follows a layered full-stack architecture with separate frontend, backend, and database services.

```mermaid
flowchart TD
    A[Browser / Mobile Device] --> B[Next.js Frontend]
    B --> C[Next.js Server-Side API Routes]
    C --> D[NestJS REST API]
    D --> E[Prisma ORM / PostgreSQL Driver]
    E --> F[(PostgreSQL)]
    D --> G[Resend Email API]
    G --> H[Attendee Email / QR Ticket]
```

### Frontend

- Responsive desktop and mobile interfaces.
- Role-specific dashboards.
- Reusable React components.
- Server-side API proxy routes.
- Secure session cookie management.
- Client-side search and pagination.

### Backend

- Modular NestJS architecture.
- REST API endpoints.
- Authentication and authorization guards.
- Server-side input validation.
- Event and attendee management.
- QR-code generation and validation.
- Transactional registration workflows.
- Email delivery integration.

### Database

The relational database contains five core entities:

- **Organization** — organizational ownership.
- **User** — staff accounts and roles.
- **Event** — event information and configuration.
- **Attendee** — registration details, QR tokens, and attendance status.
- **UserEvent** — user-to-event assignments.

```mermaid
erDiagram
    Organization ||--o{ User : contains
    Organization ||--o{ Event : owns
    User ||--o{ UserEvent : assigned
    Event ||--o{ UserEvent : includes
    Event ||--o{ Attendee : registers
```

## Role-Based Access Control

EventFlow implements three application roles with distinct permissions.

| Permission                    | Admin |    Organizer    |      Reception      |
| ----------------------------- | :---: | :-------------: | :-----------------: |
| Create and manage events      |  Yes  |       No        |         No          |
| Manage users                  |  Yes  |       No        |         No          |
| Assign staff to events        |  Yes  |       No        |         No          |
| Manage attendee registrations |  Yes  | Assigned events |         No          |
| Resend QR tickets             |  Yes  | Assigned events |         No          |
| View attendance statistics    |  Yes  | Assigned events | Reception dashboard |
| Scan QR tickets               |  Yes  | Assigned events |   Assigned event    |
| Manual check-in               |  Yes  | Assigned events |   Assigned event    |
| View check-in history         |  Yes  | Assigned events |   Assigned event    |
| Export check-in records       |  Yes  | Assigned events |   Assigned event    |

Reception accounts are restricted to a single assigned event.

## Security & Data Integrity

The application implements several security and data integrity measures:

- Password hashing using bcrypt.
- Signed JWT-based authentication.
- HTTP-only session cookies.
- Secure cookies in production.
- Server-side role and event access validation.
- Session invalidation following relevant account changes.
- Rate limiting on authentication and public registration endpoints.
- Server-side input validation.
- Database-level uniqueness constraints.
- Transactional registration number allocation.
- Atomic check-in updates to prevent duplicate check-ins.
- Parameterized SQL queries.
- CSV formula injection protection.
- Environment-based secret management.

## Production Deployment

EventFlow is deployed on Railway using three separate services:

- **Frontend:** Next.js application with server-side API proxy routes.
- **Backend:** NestJS REST API accessible through Railway's private network.
- **Database:** PostgreSQL with persistent storage.

Production infrastructure includes:

- Custom domain managed through Cloudflare.
- HTTPS encryption.
- Private service-to-service communication.
- Verified sender domain for transactional email delivery through Resend.
- Environment-based configuration and secret management.
- Automated deployments from the GitHub repository.

**Production URL:** [events.varynskyi.com](https://events.varynskyi.com)

## Getting Started

### Prerequisites

- Node.js 24 recommended
- npm
- Docker Desktop or Docker Engine with Docker Compose
- Resend API key

### 1. Clone the Repository

```bash
git clone https://github.com/oleksandrvarynskyi/eventflow.git
cd eventflow
```

### 2. Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

### 3. Configure the Backend

```bash
cd backend
npm ci
```

Create a `.env` file using `backend/.env.example` as a template.

Configure the database connection, session secret, email credentials, and initial administrator credentials.

### 4. Initialize the Database

From the backend directory, using a fresh database:

```bash
npm run db:init
npm run db:seed
```

The initialization script prepares the database schema. The seed script creates the initial organization and administrator account if an administrator does not already exist.

### 5. Start the Backend

```bash
npm run start:dev
```

The backend API is available at:

```text
http://localhost:4000/api
```

Health check:

```text
http://localhost:4000/api/health
```

### 6. Configure and Start the Frontend

Open a separate terminal from the project root:

```bash
cd frontend
npm ci
```

Create a `.env.local` file using `frontend/.env.example` as a template.

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

Sign in using the administrator credentials configured during database seeding.

## Environment Variables

### Backend

| Variable              | Description                            |
| --------------------- | -------------------------------------- |
| `DATABASE_URL`        | PostgreSQL connection string           |
| `PORT`                | Backend server port                    |
| `USER_SESSION_SECRET` | Secret used for session authentication |
| `RESEND_API_KEY`      | Resend email service API key           |
| `RESEND_FROM_EMAIL`   | Email sender address                   |
| `ADMIN_USERNAME`      | Initial administrator username         |
| `ADMIN_PASSWORD`      | Initial administrator password         |

### Frontend

| Variable              | Description                          |
| --------------------- | ------------------------------------ |
| `BACKEND_API_URL`     | Backend REST API base URL            |
| `USER_SESSION_SECRET` | Shared session authentication secret |

The frontend and backend must use the same session secret. Use a strong secret of at least 32 characters and keep all environment files containing credentials out of version control.

External email delivery requires an appropriately configured and verified sender domain in Resend.

## Build & Testing

### Backend

```bash
npm run build
npm run test:e2e
```

### Frontend

```bash
npm run build
npm run start
```

Run these commands from their respective service directories.

## Engineering Highlights

- Separation of frontend presentation, backend business logic, and database operations.
- Role-based authorization enforced at the API level.
- Transaction-safe attendee registration and registration number generation.
- Concurrent check-in protection through atomic database updates.
- Responsive reception workflows designed for desktop and mobile devices.
- Integration with an external transactional email service.
- Reproducible local database setup using Docker.
- Database initialization and administrator seeding scripts.

## Project Status

EventFlow is a functional, publicly deployed MVP developed as a full-stack portfolio project.

The application supports end-to-end event management workflows, including public registration, automated QR-code ticket delivery, attendee management, and real-time check-in through desktop and mobile interfaces.

The current version focuses on core event management workflows within a single organization. Attendee pagination is handled client-side.

The live deployment is available for portfolio demonstrations and technical evaluation.

## Author

**Oleksandr Varynskyi**

Full-Stack Developer | Calgary, Alberta, Canada

GitHub: [oleksandrvarynskyi](https://github.com/oleksandrvarynskyi)
