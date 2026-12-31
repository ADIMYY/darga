# Darga (درﺟﺔ)

Multi-tenant student evaluation API for teachers: record attendance and
assessments, compute a monthly evaluation, and generate an Arabic PDF report
for the student's guardian.

Built with NestJS, Prisma 7, PostgreSQL (Neon) and Puppeteer.

## What it does

- A teacher registers with an invite code and gets one subject.
- Students belong to one teacher. The teacher id always comes from the JWT,never from the request body.
- Another teacher's student id returns **404**, exactly like a missing one.
- The teacher records assessments, grades and attendance.
- A month is computed into an evaluation: attendance %, average and rating.
- `GET /students/:id/report?month=YYYY-MM` renders an Arabic RTL PDF(Puppeteer + Noto Kufi Arabic) with the month's grades average and rating.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | NestJS 12 (TypeScript, CommonJS) |
| ORM | Prisma 7 with `@prisma/adapter-pg` |
| Database | Neon PostgreSQL, pooled connection at runtime |
| Auth | bcrypt + JWT (passport-jwt), invite-code registration |
| Reports | Puppeteer + HTML template, font embedded as base64 |
| Tests | Jest (unit) + Supertest (e2e tenant isolation) |

## Tenant isolation in one line

Every query that touches a student, grade, assessment, attendance row or
evaluation is filtered by `teacherId` taken from the access token:
```ts
const student = await this.prisma.student.findFirst({
    where: { id, teacherId },
});
if (!student) throw new NotFoundException('Student not found');
```

`findFirst` + `teacherId` is the pattern. A `findUnique({ where: { id } })`
without the tenant filter is the bug this project is built to avoid.

## Endpoints

| Method | Route | Who |
| --- | --- | --- |
| POST | `/auth/register` | public (invite code) |
| POST | `/auth/login` | public |
| GET | `/auth/me` | any token |
| GET | `/health` | public |
| GET | `/students` | teacher |
| POST | `/students` | teacher |
| GET | `/students/:id` | teacher |
| PATCH | `/students/:id` | teacher |
| DELETE | `/students/:id` | teacher |
| GET | `/students/:id/grades` | teacher |
| GET | `/students/:id/attendance?month=YYYY-MM` | teacher |
| GET | `/students/:id/evaluations` | teacher |
| GET | `/students/:id/evaluations/:month` | teacher |
| GET | `/students/:id/report?month=YYYY-MM` | teacher |
| POST | `/assessments` | teacher |
| GET | `/assessments` | teacher |
| GET | `/assessments/:id` | teacher |
| DELETE | `/assessments/:id` | teacher |
| GET | `/assessments/:id/grades` | teacher |
| POST | `/assessments/:id/grades` | teacher |
| GET | `/assessments/:id/average` | teacher |
| POST | `/evaluations/compute` | teacher |
| POST | `/attendance` | teacher |
| GET | `/attendance?date=YYYY-MM-DD` | teacher |
| GET | `/admin/teachers` | admin |

Interactive docs: `/docs`.

## Run it locally

```bash
npm install
cp .env.example .env        # fill in the values (see below)
npx prisma migrate deploy   # apply the existing migrations
npx prisma generate         # build the Prisma client
npm run start:dev
```

Open http://localhost:3000/docs.

## Environment variables

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (`-pooler` in the host). Used by the app. |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string. Used by the Prisma CLI for migrations. |
| `JWT_SECRET` | Signs access tokens. Fresh random value per environment. |
| `INVITE_CODE` | Required to register a teacher. |
| `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` | Used once by the admin seed script. |
| `ADMIN_SEED_NAME` | Optional display name for the seeded admin. |
| `PORT` | Local port, default 3000. |
| `CORS_ORIGIN` | Comma separated allowed origins. Empty = reflect the request origin. |
| `PUPPETEER_EXECUTABLE_PATH` | Optional path to a system Chrome. Empty = Puppeteer's own download. |

## Admin account

`POST /auth/register` only creates teachers. The single admin is created once, by a script:

```bash
npx tsx prisma/seed-admin.ts
```

The script is idempotent: it creates the admin once and refuses to convert an
existing teacher account.

## PDF font

The report embeds `assets/fonts/NotoKufiArabic-Regular.ttf` as base64, so the
PDF looks the same on every machine. Without the file the report silently falls
back to the host font.

## Tests

```bash
npm run test        
npm run test:e2e    
```

The unit tests cover the month range and the evaluation figures (attendance %,
average, rating) and check that the service always passes `teacherId` to the
database. The e2e suite creates two teachers, gives each one student, and
checks that one teacher gets `404` for the other teacher's student.

Postman: import `docs/darga.postman_collection.json` and set `baseUrl`.

## Roadmap

Deliberately out of scope for now: invite-code table, frontend, email delivery
of reports, report queue, teacher deactivation. See the notes in the repo.

## License

MIT