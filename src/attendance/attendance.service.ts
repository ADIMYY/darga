import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { monthRange } from '../common/month';
import { PrismaService } from '../prisma/prisma.service';
import { RecordAttendanceDto } from './dto/record-attendance.dto';

@Injectable()
export class AttendanceService {
    constructor(private readonly prisma: PrismaService) {}

    async record(dto: RecordAttendanceDto, teacherId: string) {
        const studentIds = [ ...new Set(dto.records.map((row) => row.studentId)) ];

        // Same rule as everywhere else: the filter carries teacherId, so a
        // student of another teacher is indistinguishable from a missing one.
        const his = await this.prisma.student.findMany({
            where: { id: { in: studentIds }, teacherId },
            select: { id: true },
        });

        if (his.length !== studentIds.length) {
            throw new NotFoundException('Student not found');
        }

        const seen = new Set<string>();

        for (const row of dto.records) {
            const key = `${row.studentId}|${row.date}`;
            
            if (seen.has(key)) {
                throw new BadRequestException(
                    'The same student and date appears twice',
                );
            }
            seen.add(key);
            
            const today = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Africa/Cairo',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(new Date());
            
            if (row.date.slice(0, 10) > today) {
                throw new BadRequestException('The date is in the future');
            }
        }

        await this.prisma.$transaction(
            dto.records.map((row) => {
                const date = new Date(row.date);

                return this.prisma.attendance.upsert({
                    where: { studentId_date: { studentId: row.studentId, date } },
                    create: {
                        studentId: row.studentId,
                        date,
                        status: row.status,
                        teacherId,
                    },
                    update: { status: row.status },
                });
            }),
        );

        return { saved: dto.records.length }
    }

    async byStudent(studentId: string, month: string, teacherId: string) {
        await this.assertStudent(studentId, teacherId);

        const { start, end } = monthRange(month);

        return this.prisma.attendance.findMany({
            where: { studentId, teacherId, date: { gte: start, lt: end } },
            orderBy: { date: 'asc' },
            select: { id: true, date: true, status: true },
        });
    }

    async byDay(date: string, teacherId: string) {
        return this.prisma.attendance.findMany({
            where: { teacherId, date: new Date(date) },
            orderBy: { student: { name: 'asc' } },
            include: {
                student: {
                    select: { id: true, name: true, code: true, className: true },
                },
            },
        });
    }

    private async assertStudent(studentId: string, teacherId: string) {
        const student = await this.prisma.student.findFirst({
            where: { id: studentId, teacherId },
            select: { id: true },
        });
        if (!student) {
            throw new NotFoundException('Student not found');
        }
    }
}