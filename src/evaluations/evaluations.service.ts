import { Injectable, NotFoundException } from '@nestjs/common';
import { monthRange } from '../common/month';
import { PrismaService } from '../prisma/prisma.service';
import { ratingFor } from './ratings';

export interface MonthFigures {
    attendancePercent: number;
    averageScore: number;
    rating: ReturnType<typeof ratingFor>;
}

@Injectable()
export class EvaluationsService {
    constructor(private readonly prisma: PrismaService) {}

    async computeMonth(month: string, teacherId: string) {
        const students = await this.prisma.student.findMany({
            where: { teacherId },
            select: { id: true },
        });

        const computed: string[] = [];
        const skipped: string[] = [];

        for (const student of students) {
            const figures = await this.figuresFor(student.id, teacherId, month);

            if (!figures) {
                skipped.push(student.id);
                continue;
            }

            await this.prisma.evaluation.upsert({
                where: {studentId_month: { studentId: student.id, month }},
                create: {
                    studentId: student.id,
                    teacherId,
                    month,
                    ...figures,
                },
                update: figures,
            });

            computed.push(student.id);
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

    /**
     * Returns null when the month has no grades at all: writing a 0 there would
     * say "the student failed" when the truth is "nothing was recorded".
     */
    private async figuresFor(
        studentId: string,
        teacherId: string,
        month: string
    ): Promise<MonthFigures | null> {
        const { start, end } = monthRange(month);

        const [attendance, grades] = await Promise.all([
            this.prisma.attendance.groupBy({
                by: ['status'],
                where: { studentId, teacherId, date: { gte: start, lt: end } },
                _count: { _all: true },
            }),
            this.prisma.grade.findMany({
                where: {
                    studentId,
                    teacherId,
                    assessment: { date: { gte: start, lt: end } },
                },
                select: { score: true, assessment: { select: { maxScore: true } } },
            }),
        ]);

        if (grades.length === 0) {
            return null;
        }

        const daysRecorded = attendance.reduce(
            (sum, row) => sum + row._count._all,
            0
        );

        const daysAttended = attendance.reduce(
            (sum, row) => row.status === 'ABSENT' ? sum : sum + row._count._all,
            0
        );

        const attendancePercent = 
            daysRecorded === 0
                ? 0
                : Math.round((daysAttended / daysRecorded) * 1000) / 10;

        // Each grade becomes a percentage of its own assessment, percent(8/10) === percent(16/20)
        const averageScore = 
            Math.round(
                (grades.reduce(
                    (sum, row) => sum + (row.score / row.assessment.maxScore) * 100,
                    0
                ) / 
                    grades.length) * 
                    10,
            ) / 10;

        return {
            attendancePercent,
            averageScore,
            rating: ratingFor(averageScore)
        };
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