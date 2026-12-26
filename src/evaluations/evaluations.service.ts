import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceCount, computeFigures, GradePoint } from './figures';
import { monthRange } from '../common/month';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class EvaluationsService {
    constructor(private readonly prisma: PrismaService) {}

    async computeMonth(month: string, teacherId: string) {
        const { start, end } = monthRange(month);

        // Three queries for the whole class, whatever its size.
        const [students, attendance, grades] = await Promise.all([
            this.prisma.student.findMany({
                where: { teacherId },
                select: { id: true },
            }),
            this.prisma.attendance.groupBy({
                by: ['studentId', 'status'],
                where: { teacherId, date: { gte: start, lt: end } },
                _count: { _all: true },
            }),
            this.prisma.grade.findMany({
                where: { teacherId, assessment: { date: { gte: start, lt: end } } },
                select: {
                    studentId: true,
                    score: true,
                    assessment: { select: { maxScore: true } },
                },
            }),
        ]);

        const attendanceBy = new Map<string, AttendanceCount[]>();
        for (const row of attendance) {
            const list = attendanceBy.get(row.studentId) ?? [];
            list.push({ status: row.status, count: row._count._all });
            attendanceBy.set(row.studentId, list);
        }

        const gradesBy = new Map<string, GradePoint[]>();
        for (const row of grades) {
            const list = gradesBy.get(row.studentId) ?? [];
            list.push({ score: row.score, maxScore: row.assessment.maxScore });
            gradesBy.set(row.studentId, list);
        }

        const computed: string[] = [];
        const skipped: string[] = [];
        const writes: Prisma.PrismaPromise<unknown>[] = [];

        for (const student of students) {
            const figures = computeFigures(
                attendanceBy.get(student.id) ?? [],
                gradesBy.get(student.id) ?? [],
            );

            if (!figures) {
                skipped.push(student.id);
                continue;
            }

            writes.push(
                this.prisma.evaluation.upsert({
                    where: { studentId_month: { studentId: student.id, month } },
                    create: { studentId: student.id, teacherId, month, ...figures },
                    update: figures,
                }),
            );

            computed.push(student.id);
        }

        if (writes.length > 0) {
            await this.prisma.$transaction(writes);
        }

        return { month, students: students.length, computed, skipped };
    }

    async listForStudent(studentId: string, teacherId: string) {
        await this.assertStudent(studentId, teacherId);

        return await this.prisma.evaluation.findMany({
            where: { studentId, teacherId },
            orderBy: { month: 'desc' },
        });
    }

    async one(studentId: string, month: string, teacherId: string) {
        const evaluation = await this.prisma.evaluation.findFirst({
            where: { studentId, teacherId, month },
        });

        if (!evaluation) {
            throw new NotFoundException(
                `No evaluation for ${month}. Run POST /evaluations/compute first`,
            );
        }

        return evaluation;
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