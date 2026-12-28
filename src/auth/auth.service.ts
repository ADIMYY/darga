import {
    ConflictException,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const BCRYPT_ROUNDS = 10;

const DUMMY_HASH = bcrypt.hashSync('not-a-real-passowrd', BCRYPT_ROUNDS);

/**
* Compare without leaking where the two strings differ. Length still leaks,
* which is fine: the code's length is not the secret.
*/
function sameSecret(given: string, expected: string | undefined): boolean {
    if (!expected) {
        return false;
    }
    
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    
    return a.length === b.length && timingSafeEqual(a, b);
}

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwt: JwtService,
    ) {}

    async register(dto: RegisterDto) {
        if (!sameSecret(dto.inviteCode, process.env.INVITE_CODE)) { // why invite code check is 1th in auth service
            throw new ForbiddenException('Invite code is not valid');
        }

        const password = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

        try {
            return await this.prisma.user.create({
                data: {
                    name: dto.name,
                    email: dto.email,
                    password,
                    subject: { create: { name: dto.subjectName } }
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    createdAt: true,
                    subject: { select: { id: true, name: true, } },
                },
            })
        } catch (error) {
            if ((error as { code?: string }).code === 'P2002') {
                throw new ConflictException('this email is already registerd')
            }
            throw error;
        }
    }

    async login(dto: LoginDto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
            select: {
                id: true,
                name: true,
                email: true,
                password: true,
                role: true,
            },
        });

        const hash = user?.password ?? DUMMY_HASH;
        const same = await bcrypt.compare(dto.password, hash);

        if (!user || !same) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const accesstoken = await this.jwt.signAsync({
            sub: user.id,
            role: user.role,
        });

        return {
            access_token: accesstoken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        };
    }
}