# Darga (درﺟﺔ)

Multi-tenant student evaluation API for teachers: record attendance and
grades, and generate a monthly PDF report for the student's guardian.

Built with NestJS, Prisma and PostgreSQL.

## What it does

- A teacher registers with an invite code and gets one subject.
- Students belong to one teacher. Another teacher's student id returns 404, exactly like a missing one.
- The teacher records assessments, grades and attendance.
- A month is computed into an evaluation: attendance %, average and rating.
- `GET /students/:id/report?month=YYYY-MM` renders an Arabic RTL PDF
  (Puppeteer) with the month's grades, average and rating.

## Stack

NestJS · Prisma 7 · PostgreSQL (Neon) · Puppeteer · bcrypt + JWT

## Endpoints

| Method | Route | Who |
| --- | --- | --- |
| POST | `/auth/register` | public (invite code) |
| POST | `/auth/login` | public |
| GET | `/auth/me` | any token |
| GET | `/students` | teacher |
| POST | `/students` | teacher |
| GET | `/students/:id` | teacher |
| PATCH | `/students/:id` | teacher |
| DELETE | `/students/:id` | teacher |
| GET | `/students/:id/grades` | teacher |
| GET | `/students/:id/evaluations` | teacher |
| GET | `/students/:id/evaluations/:month` | teacher |
| GET | `/students/:id/report?month=YYYY-MM` | teacher |
| POST | `/assessments` | teacher |
| GET | `/assessments` | teacher |
| GET | `/assessments/:id` | teacher |
| GET | `/assessments/:id/grades` | teacher |
| POST | `/assessments/:id/grades` | teacher |
| GET | `/assessments/:id/average` | teacher |
| POST | `/evaluations/compute` | teacher |
| POST | `/attendance` | teacher |
| GET | `/attendance/day?date=YYYY-MM-DD` | teacher |
| GET | `/students/:id/attendance?month=YYYY-MM` | teacher |
| GET | `/admin/teachers` | admin |

Swagger: `/docs`

```bash
npm install
cp .env.example .env      # fill in the values below
npx prisma migrate deploy
npx prisma generate
npm run start:dev
```

## Environment

| Variable | What |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | signing key for access tokens |
| `INVITE_CODE` | the code a new teacher needs to register |
| `ADMIN_SEED_EMAIL` | admin email for the seed script |
| `ADMIN_SEED_PASSWORD` | admin password for the seed script |
| `CORS_ORIGIN` | allowed origin(s), comma separated |
| `PUPPETEER_EXECUTABLE_PATH` | Chromium path on the server (optional) |

## Admin account

```bash
npx ts-node prisma/seed-admin.ts
```

## PDF font

The report embeds `assets/fonts/NotoKufiArabic-Regular.ttf`. Without it the
PDF falls back to the host's Arabic font.

## Tests

```bash
npm run test
npm run test:e2e
```