# Eventora — Event Ticket Booking System

Eventora is a full-stack event ticket booking application. Users can create an account, sign in, browse and filter upcoming events, book tickets, and cancel eligible bookings. Administrators use the same portal to create, update, delete events, and add capacity.

The project consists of a React/Vite frontend and an Express/Prisma backend backed by PostgreSQL. Authentication uses JWTs, and the interface/API permissions change according to the signed-in user's role.

## Features

### Attendee features

- Register and log in with validated credentials.
- Browse upcoming events and filter by name, venue, category, date range, and price range.
- View event details, availability, price per seat, and a ticket quantity selector.
- Book one or more available tickets.
- View personal bookings and cancel confirmed bookings before an event starts.

### Administrator features

- Create events with a title, category, description, venue, date, price, and capacity.
- Edit or delete events.
- Add seats to an existing event.
- Role-based authorization protects administrator-only API routes and UI actions.

### Security and reliability

- Password hashing with bcrypt; password hashes are never returned by the API.
- JWT-protected event and booking routes.
- Zod validation for request data, strong passwords, and positive whole-number ticket quantities.
- Prisma transactions and conditional updates to prevent overbooking and duplicate cancellation seat restoration.
- Unique event-code validation and prevention of booking past events.
- Automated backend and frontend tests with Vitest; backend API tests use Supertest.

## Technology stack

| Area | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Axios, React Router |
| Backend | Node.js, TypeScript, Express, Zod, JWT, bcryptjs |
| Database | PostgreSQL, Prisma ORM |
| Testing | Vitest, React Testing Library, Supertest |

## Project structure

```text
.
├── backend/                 # Express API, Prisma schema/migrations, and API tests
│   ├── prisma/
│   ├── src/
│   └── tests/
├── frontend/                # React/Vite client, services, components, and UI tests
│   ├── src/
│   └── tests/
├── prompts/                 # Original implementation/testing prompts
└── .env.example             # Backend environment-variable template
```

## Prerequisites

- Node.js 20 or later
- npm 10 or later
- PostgreSQL 14 or later

## Run locally

### 1. Clone and install dependencies

```bash
git clone <your-repository-url>
cd event-ticket-booking

cd backend
npm ci

cd ../frontend
npm ci
```

### 2. Create a PostgreSQL database

Create a database (for example, `eventora`):

```sql
CREATE DATABASE eventora;
```

### 3. Configure and start the backend

Create `backend/.env` with a valid PostgreSQL URL and a strong JWT secret:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/eventora?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=3000
```

Generate the Prisma client and apply the committed migrations:

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

For local schema changes during development, use `npx prisma migrate dev` instead of `npx prisma migrate deploy`.

Start the backend server:

```bash
npx tsx src/server.ts
```

The API runs at `http://localhost:3000`.

### 4. Configure and start the frontend

Open a second terminal and create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
```

Vite exposes browser environment variables with the `VITE_` prefix. The application code also supports `API_BASE_URL` when it is made available by the build environment.

Run the frontend:

```bash
cd frontend
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

### 5. First-use notes

1. Register a user from the home page to test attendee features.
2. New registrations intentionally receive the `USER` role.
3. To test admin features locally, change a user's database role to `ADMIN`, then log in again so the JWT contains the updated role.
4. Create future-dated events before booking; past events cannot be booked.

## Tests and checks

```bash
# Backend API and business-rule tests
cd backend
npm test

# Frontend component/service tests
cd ../frontend
npm test

# Frontend linting and production build
npm run lint
npm run build
```

## API overview

Protected endpoints require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a regular-user account |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/events` | Authenticated | List upcoming events |
| GET | `/api/events/search` | Authenticated | Search/filter upcoming events |
| POST | `/api/events` | Admin | Create an event |
| PUT / PATCH | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/add-seats` | Admin | Add available seats |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| GET | `/api/bookings/me` | Authenticated | Get the current user's bookings |
| GET | `/api/bookings/:id` | Owner | Get one booking |
| POST / DELETE | `/api/bookings/:id/cancel` | Owner | Cancel an eligible booking |

## Screenshots

Add your screenshots under `screenshots/` before submission. Recommended captures are the login page, sign-up page, attendee event browser/booking dialog, attendee bookings tab, and administrator event-management view.

```md
![Login screen](screenshots/login.png)
![Sign-up screen](screenshots/signup.png)
![Event browser and booking dialog](screenshots/events-and-booking.png)
![Admin event management](screenshots/admin-events.png)
```

## My AI Usage

I used Antigravity, an AI coding assistant, as a development aid. It helped generate initial test scaffolding, component boilerplate, and implementation drafts for authentication, event, booking, and administrator workflows. It also assisted with debugging and expanding test coverage.

I provided the requirements and follow-up corrections, reviewed the generated work, verified the end-to-end flows, and retained responsibility for the final code and technical decisions. AI co-authorship is disclosed in the relevant Git commit messages.
