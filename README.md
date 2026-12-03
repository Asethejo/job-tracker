# Job Application Tracker

Track every job application, follow-up, contact, and interview in one place, so nothing slips through the cracks.

## Features
- **Pipeline dashboard:** response rate, interview rate, offers, and an 8-week application chart
- **Needs action:** follow-ups due today or overdue, plus applications with no update in 7+ days
- **One-click follow-up:** logs the follow-up and sets the next reminder 7 days out
- **Calendar export:** download follow-up reminders as an `.ics` file for Google Calendar or Outlook
- **Activity timeline:** log calls, emails, interviews, and notes; status changes are logged automatically
- **Contacts:** save recruiters and hiring managers and link them to applications
- **Job links and priority:** store the posting URL and rate each application with stars
- **Search, filters, and CSV export**
- **Dark mode**, sidebar layout, and per-user data isolation
- **API tests** with Vitest and Supertest

## Prerequisites
- Node.js 20 or newer
- Docker Desktop (for PostgreSQL), or a local PostgreSQL 14+ install

## Setup

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Start the backend
```bash
cd backend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npx prisma migrate dev --name init
npm run dev
```
The API runs at http://localhost:4000. Check http://localhost:4000/api/health.

### 3. Start the frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Upgrading from the first version
If you already ran the earlier version, keep your `backend/.env` file, then run:
```bash
cd backend
npm install
npx prisma migrate dev --name features
npm run dev
```
The new migration adds the activity log, contacts, job links, and priority without touching existing data.

## Running the tests
```bash
cd backend
npm test
```
The tests use the same database, so start PostgreSQL first.

## API overview
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in |
| GET | /api/applications | List applications (`?status=`, `?search=`) |
| POST | /api/applications | Create an application |
| GET | /api/applications/stats | Dashboard metrics, follow-ups, stale applications |
| GET | /api/applications/calendar.ics | Follow-up reminders as a calendar file |
| GET | /api/applications/:id | Application with activities and contacts |
| PATCH | /api/applications/:id | Update an application (status changes are logged) |
| DELETE | /api/applications/:id | Delete an application |
| POST | /api/applications/:id/activities | Log an activity |
| DELETE | /api/applications/:id/activities/:activityId | Delete an activity |
| GET | /api/contacts | List contacts |
| POST | /api/contacts | Create a contact |
| DELETE | /api/contacts/:id | Delete a contact |

## Project structure
```
job-tracker/
├── docker-compose.yml
├── backend/
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── index.ts, app.ts, config.ts, db.ts
│   │   ├── middleware/auth.ts
│   │   └── routes/ (auth.ts, applications.ts, contacts.ts)
│   └── tests/api.test.ts
└── frontend/
    └── src/
        ├── api.ts, types.ts, format.ts, toast.tsx, auth.tsx
        ├── App.tsx, index.css, main.tsx
        └── components/ (Dashboard, ApplicationsPage, ApplicationDetail,
                         ApplicationForm, ContactsPage, Modal, Stars, AuthPage)
```

## Troubleshooting
- **Can't connect to the database:** make sure `docker compose up -d` is running and `DATABASE_URL` in `backend/.env` matches `docker-compose.yml`.
- **Port in use:** stop the other program, or change `PORT` in `backend/.env` and the proxy target in `frontend/vite.config.ts`.
- **Schema errors after pulling changes:** run `npx prisma migrate dev` in the backend folder.

## Ideas for next steps
- Email reminders for follow-ups
- Deploy with a Dockerfile for the backend and hosted PostgreSQL
- Token refresh and automatic logout when the session expires
- GitHub Actions to run the tests on every push

## Deploying to Render (free)

1. **Database:** create a free project at https://neon.tech and copy the connection string (it includes `sslmode=require`).
2. **Code:** push the project to a GitHub repository. Make sure `backend/.env` is not uploaded (the `.gitignore` already excludes it), and that `backend/prisma/migrations` is included.
3. **Render:** go to https://render.com, choose **New > Blueprint**, select your repository, and it reads `render.yaml`. When asked for `DATABASE_URL`, paste the Neon connection string. `JWT_SECRET` is generated automatically.
4. Wait for the build. The app starts, applies the database migrations, and serves both the API and the website from one URL.

Free Render services sleep when idle, so the first visit after a pause can take up to a minute.

## Upgrading from v2 to v3
Copy the v3 files over your existing project, keeping `backend/prisma/migrations`. Then run:
```bash
cd backend
npm install
npx prisma migrate dev --name v3
npm run dev
```
