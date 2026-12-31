import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from './../src/app.module';
import { PrismaClient } from './../src/generated/prisma/client';

/**
 * One test, one promise: a teacher never reaches another teacher's student.
 *
 * Run it with:  npm run test:e2e -- tenant-isolation
 * It writes two teachers and two students to the database in .env, then
 * deletes them in afterAll. Point DATABASE_URL at a branch you can dirty
 * (a Neon branch of its own is the clean way to do it).
 */

const PASSWORD = 'Passw0rd!2026';

describe('Tenant isolation (e2e)', () => {
    let app: INestApplication<App>;
    let prisma: PrismaClient;
    let inviteCode = '';
    
    const stamp = Date.now();
    const emailA = `tenant-a-${stamp}@darga.test`;
    const emailB = `tenant-b-${stamp}@darga.test`;
    
    let tokenA = '';
    let tokenB = '';
    let studentAId = '';
    let studentBId = '';
    
    const http = () => app.getHttpServer();

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
        
        app = moduleRef.createNestApplication();
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );
        await app.init();
        
        // ConfigModule has loaded .env by now.
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
            throw new Error('DATABASE_URL is missing: create .env before running e2e');
        }
        inviteCode = process.env.INVITE_CODE ?? '';
        if (!inviteCode) {
            throw new Error('INVITE_CODE is missing: registration would be refused');
        }
        
        prisma = new PrismaClient({
            adapter: new PrismaPg({ connectionString }),
        });
    });

    afterAll(async () => {
        if (prisma) {
            await prisma.user.deleteMany({
                where: { email: { in: [emailA, emailB] } },
            });
            await prisma.$disconnect();
        }
        
        if (app) {
            await app.close();
        }
    });

    async function register(email: string, subjectName: string) {
        await request(http())
            .post('/auth/register')
            .send({
                name: 'Demo Teacher',
                email,
                password: PASSWORD,
                subjectName,
                inviteCode,
            })
            .expect(201);
    }

    async function login(email: string): Promise<string> {
        const res = await request(http())
            .post('/auth/login')
            .send({ email, password: PASSWORD })
            .expect(201);
        return res.body.access_token;
    }

    it('creates two teachers, each with one student', async () => {
        await register(emailA, 'Mathematics');
        await register(emailB, 'Arabic');
        
        tokenA = await login(emailA);
        tokenB = await login(emailB);
        
        expect(tokenA).toBeTruthy();
        expect(tokenB).toBeTruthy();
        
        const createdA = await request(http())
            .post('/students')
            .set('Authorization', `Bearer ${tokenA}`)
            .send({
                name: 'Student A',
                code: 'A-1',
                className: '1/1',
                phone: '+201012345678',
            })
            .expect(201);
        
        const createdB = await request(http())
            .post('/students')
            .set('Authorization', `Bearer ${tokenB}`)
            .send({
                name: 'Student B',
                code: 'B-1',
                className: '2/1',
                phone: '+201098765432',
            })
            .expect(201);
        
        studentAId = createdA.body.id;
        studentBId = createdB.body.id;
        
        expect(studentAId).toBeTruthy();
        expect(studentBId).toBeTruthy();
    });

    it('lets each teacher read their own student', async () => {
        await request(http())
            .get(`/students/${studentAId}`)
            .set('Authorization', `Bearer ${tokenA}`)
            .expect(200);
        await request(http())
            .get(`/students/${studentBId}`)
            .set('Authorization', `Bearer ${tokenB}`)
            .expect(200);
    });

    it("returns 404 when teacher B reads teacher A's student", async () => {
        const res = await request(http())
            .get(`/students/${studentAId}`)
            .set('Authorization', `Bearer ${tokenB}`)
            .expect(404);
        // 404 and not 403: the id must look like it does not exist at all.
        expect(res.body.message).toBe('Student not found');
    });

    it("returns 404 when teacher B updates teacher A's student", async () => {
        await request(http())
            .patch(`/students/${studentAId}`)
            .set('Authorization', `Bearer ${tokenB}`)
            .send({ name: 'Changed Name' })
            .expect(404);
    });

    it("returns 404 when teacher B deletes teacher A's student", async () => {
        await request(http())
            .delete(`/students/${studentAId}`)
            .set('Authorization', `Bearer ${tokenB}`)
            .expect(404);
    });

    it('leaves teacher A list untouched and the student still there', async () => {
        const list = await request(http())
            .get('/students')
            .set('Authorization', `Bearer ${tokenB}`)
            .expect(200);
        const ids = (list.body as Array<{ id: string }>).map((row) => row.id);
        expect(ids).not.toContain(studentAId);
        expect(ids).toContain(studentBId);
        const stillThere = await request(http())
            .get(`/students/${studentAId}`)
            .set('Authorization', `Bearer ${tokenA}`)
            .expect(200);
        expect(stillThere.body.name).toBe('Student A');
    });
});