import { monthRange } from '../common/month';
import type { PrismaService } from '../prisma/prisma.service';
import { ratingFor } from './ratings';

export interface MonthFigures {
    attendancePercent: number | null;
    averageScore: number;
    rating: ReturnType<typeof ratingFor>;
}

export interface AttendanceCount {
    status: string;
    count: number;
}

export interface GradePoint {
    score: number;
    maxScore: number;
}

/**
 * The one place where a month is turned into numbers. Both the stored
 * Evaluation and the PDF report call this, so they can never disagree.
 * Returns null when the month has no grades at all: writing a 0 there would
 * say "the student failed" when the truth is "nothing was recorded".
*/
export function computeFigures(
    attendance: AttendanceCount[],
    grades: GradePoint[],
): MonthFigures | null {
    if (grades.length === 0) {
        return null;
    }

    const daysRecorded = attendance.reduce((sum, row) => sum + row.count, 0);

    const daysAttended = attendance.reduce(
        (sum, row) => (row.status === 'ABSENT' ? sum : sum + row.count),
        0,
    );

    const attendancePercent =
        daysRecorded === 0
            ? null
            : Math.round((daysAttended / daysRecorded) * 1000) / 10;

    // Each grade becomes a percentage of its own assessment,
    // so percent(9/10) === percent(20/20) === 100.
    const averageScore =
        Math.round(
            (grades.reduce(
                (sum, row) => sum + (row.score / row.maxScore) * 100,
                0,
            ) /
                grades.length) *
                10,
        ) / 10;

    return {
        attendancePercent,
        averageScore,
        rating: ratingFor(averageScore),
    };
}

/** One student, for the PDF and for GET /students/:id/evaluations/:month. */
export async function monthFigures(
    prisma: PrismaService, 
    studentId: string, 
    teacherId: string, 
    month: string
): Promise<MonthFigures | null> {
    const { start, end } = monthRange(month);

    const [attendance, grades] = await Promise.all([
        prisma.attendance.groupBy({
            by: ['status'],
            where: { studentId, teacherId, date: { gte: start, lt: end } },
            _count: { _all: true },
        }),
        prisma.grade.findMany({
            where: {
                studentId,
                teacherId,
                assessment: { date: { gte: start, lt: end } },
            },
            select: { score: true, assessment: { select: { maxScore: true } } },
        }),
    ]);

    return computeFigures(
        attendance.map((row) => ({
            status: row.status,
            count: row._count._all,
        })),
        grades.map((row) => ({
            score: row.score,
            maxScore: row.assessment.maxScore,
        })),
    );
}