import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

export interface JwtPayload {
    sub: string;
    role: string;
    iat?: number;
    exp?: number;
}

export interface RequestUser {
    id: string;
    role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        config: ConfigService, 
        private readonly prisma: PrismaService
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: config.getOrThrow<string>('JWT_SECRET')
        });
    }

    async validate(payload: JwtPayload): Promise<RequestUser> {
        // The token proves who signed in, not what they are allowed to do now:
        // a role read from the token stays true for its whole lifetime (1d).
        const user = await this.prisma.user.findUnique({
            where : { id: payload.sub },
            select: { id: true, role: true },
        });

        if (!user) {
            throw new UnauthorizedException('Session is no longer valid');
        }

        return { id: user.id, role: user.role };
    }
}