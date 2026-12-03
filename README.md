# Job Application Tracker

A full-stack web app for managing a job search. Track applications through each stage, never miss a follow-up, keep a log of every conversation, and save the recruiters you talk to.

**Live demo:** https://job-tracker-487k.onrender.com/

## Why this exists

Job searches get messy quickly. Follow-ups are forgotten, interview dates are scattered across email, and it's hard to tell which applications are going nowhere. This app puts everything in one place and highlights what needs attention today.

## Features

- **Dashboard:** response rate, interview rate, offers, an eight-week application chart, and upcoming interviews
- **Needs action:** follow-ups that are due or overdue, plus applications with no update in seven or more days
- **One-click follow-up:** logs the follow-up and schedules the next reminder seven days later
- **Board and table views:** drag cards between Applied, Interviewing, Offer, and Rejected columns, or switch to a sortable table
- **Activity timeline:** log calls, emails, interviews, and notes. Status changes are recorded automatically
- **Interview scheduling:** set interview dates and times, and see them on the dashboard
- **Contacts:** save recruiters and hiring managers, and link them to specific applications
- **Calendar export:** download follow-up reminders as an `.ics` file for Google Calendar or Outlook
- **Job links and priority:** store the posting URL and rate each application with up to five stars
- **Search, filters, and CSV export**
- **Dark mode**
- **Private data:** each account only sees its own applications and contacts

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, custom CSS with light and dark themes
- **Backend:** Node.js, Express 5, TypeScript, Zod validation, JWT authentication, bcrypt password hashing, express-rate-limit
- **Database:** PostgreSQL with Prisma ORM and versioned migrations
- **Testing:** Vitest and Supertest
- **Deployment:** Render (web service that serves both the API and the website), Neon (managed PostgreSQL)
- **Local development:** Docker Compose for PostgreSQL

## Project structure

```
job-tracker/
├── package.json              Build and start scripts used by Render
├── render.yaml               Render Blueprint configuration
├── docker-compose.yml        Local PostgreSQL
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     Database models
│   │   └── migrations/       Database migration history
│   ├── src/
│   │   ├── index.ts          Server entry point
│   │   ├── app.ts            Express app, routes, and static file serving
│   │   ├── config.ts         Environment configuration
│   │   ├── db.ts             Prisma client
│   │   ├── middleware/auth.ts
│   │   └── routes/           auth, applications, and contacts
│   └── tests/api.test.ts
└── frontend/
    └── src/
        ├── components/       Dashboard, Applications, Board, Contacts, and more
        ├── api.ts            API client
        └── App.tsx           Layout and navigation
```

## Running locally

### Prerequisites

- Node.js 20 or newer
- Docker Desktop, or a local PostgreSQL 14+ installation

### 1. Start the database

```bash
docker compose up -d
```

### 2. Start the backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev
```

On Windows, use `copy .env.example .env` instead of `cp`.

The API runs at http://localhost:4000. Check it at http://localhost:4000/api/health.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` requests to the backend.

### Running the tests

The tests use the same database, so start PostgreSQL first:

```bash
cd backend
npm test
```

## Environment variables

Set these in `backend/.env` for local development, or in the Render dashboard for production.

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes in production | Random string of at least 32 characters used to sign login tokens |
| `PORT` | No | Server port. Defaults to 4000 locally and is set by Render in production |
| `NODE_ENV` | No | Set to `production` on Render. This enables the secret check and serves the built frontend |

## Deployment

The app runs as a single Render web service. The build step compiles the frontend and backend, and the start step applies database migrations before the server begins listening.

1. **Create a database.** Sign up at [neon.tech](https://neon.tech), create a project, and copy the connection string. It ends with `?sslmode=require`.
2. **Fork or push this repository to GitHub.** Keep `backend/prisma/migrations` in the repository so the database schema can be built on a fresh server.
3. **Create the service on Render.** Sign up at [render.com](https://render.com), choose **New > Blueprint**, and select the repository. Render reads `render.yaml`.
4. **Enter `DATABASE_URL`** when Render asks for it. `JWT_SECRET` is generated automatically.
5. Wait for the deploy to finish, then open the service URL.

Free Render services sleep after a period of inactivity, so the first request after a pause can take up to a minute.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and receive a token |
| GET | `/api/applications` | List applications (`?status=` and `?search=` filters) |
| POST | `/api/applications` | Create an application |
| GET | `/api/applications/stats` | Dashboard metrics, follow-ups, stale applications, and upcoming interviews |
| GET | `/api/applications/calendar.ics` | Follow-up reminders as a calendar file |
| GET | `/api/applications/:id` | Application with its activities and contacts |
| PATCH | `/api/applications/:id` | Update an application. Status changes are logged automatically |
| DELETE | `/api/applications/:id` | Delete an application |
| POST | `/api/applications/:id/activities` | Log an activity |
| DELETE | `/api/applications/:id/activities/:activityId` | Delete an activity |
| GET | `/api/contacts` | List contacts |
| POST | `/api/contacts` | Create a contact |
| DELETE | `/api/contacts/:id` | Delete a contact |

Protected endpoints require an `Authorization: Bearer <token>` header.

## Security

- Passwords are hashed with bcrypt and must contain at least one letter and one number.
- Login and registration are rate-limited to 30 requests per 15 minutes per IP address.
- The server refuses to start in production without a strong `JWT_SECRET`.
- Each request checks that the account still exists, so tokens from a deleted account are rejected.
- Every query is scoped to the logged-in user.

## Troubleshooting

- **Cannot connect to the database:** make sure `docker compose up -d` is running and that `DATABASE_URL` in `backend/.env` matches `docker-compose.yml`.
- **Port already in use:** stop the other program, or change `PORT` in `backend/.env` and the proxy target in `frontend/vite.config.ts`.
- **Schema errors after pulling changes:** run `npx prisma migrate dev` in the `backend` folder.
- **Render build fails:** check the build log. Development dependencies must be installed during the build, which the `build` script in the root `package.json` handles.

## Roadmap

- Email reminders for follow-ups
- Password change and profile settings
- Automatic logout when a session expires in the browser
- GitHub Actions to run the tests on every push

## License

This project is available for personal and educational use.
