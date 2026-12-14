import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../auth/decorators/current-user.decorator';

@Injectable()
export class TeachersService {
    constructor(private readonly prisma: PrismaService) {}

    async findAll(user: RequestUser) {
        if (user.role !== 'ADMIN') {
            throw new ForbiddenException('Admins only');
        }

        return this.prisma.user.findMany({
            where: { role: 'TEACHER' },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                subject: { select: { id: true, name: true } },
            },
        });
    }
}
