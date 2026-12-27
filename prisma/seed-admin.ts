import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD;
const ADMIN_NAME = process.env.ADMIN_SEED_NAME ?? 'Adimy';


async function main() {
    // console.log('1 env ok: ', Boolean(process.env.DATABASE_URL), ADMIN_EMAIL, Boolean(ADMIN_PASSWORD));
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is missing from .env');
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        throw new Error(
        'Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in .env first',
        );
    }

    const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString }),
        omit: { user: { password: true } },
    });

    try {
        // console.log('2 query start');
        const existing = await prisma.user.findUnique({
            where: { email: ADMIN_EMAIL },
            select: { id: true, role: true },
        });
        // console.log('3 query done', existing);

        if (existing && existing.role !== 'ADMIN') {
            throw new Error(
                `That email already belongs to a ${existing.role} account. Refusing to convert it`,
            );
        }

        if (existing) {
            console.log('admin already exists: ', ADMIN_EMAIL, existing.id);
            return;
        }

        // console.log('4 hash passord start');
        const password = bcrypt.hashSync(ADMIN_PASSWORD as string, 10);
        // console.log('5 hash passord done, length', password.length);

        const admin = await prisma.user.create({
            data: {
                name: ADMIN_NAME,
                email: ADMIN_EMAIL,
                password,
                role: 'ADMIN',
            },
            select: { id: true, email: true, role: true },
        });

        console.log('admin created: ', admin.email, admin.role, admin.id);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});