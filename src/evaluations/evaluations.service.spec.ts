import { NotFoundException } from '@nestjs/common';
import { EvaluationsService } from './evaluations.service';
import type { PrismaService } from '../prisma/prisma.service';

/** A PrismaService stand-in: every call the service makes is a jest mock. */
function makePrisma() {
    const prisma = {
        student: { findMany: jest.fn(), findFirst: jest.fn() },
        attendance: { groupBy: jest.fn() },
        grade: { findMany: jest.fn() },
        evaluation: { upsert: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() },
        $transaction: jest.fn((operations: Promise<unknown>[]) =>
            Promise.all(operations),
        ),
    };
    prisma.evaluation.upsert.mockResolvedValue({});
    return prisma;
}

function makeService(prisma: ReturnType<typeof makePrisma>) {
    return new EvaluationsService(prisma as unknown as PrismaService);
}

describe('EvaluationsService.computeMonth', () => {
    it('scopes every query to the teacher that came from the token', async () => {
        const prisma = makePrisma();
        prisma.student.findMany.mockResolvedValue([{ id: 's1' }]);
        prisma.attendance.groupBy.mockResolvedValue([]);
        prisma.grade.findMany.mockResolvedValue([
            { studentId: 's1', score: 18, assessment: { maxScore: 20 } },
        ]);
        await makeService(prisma).computeMonth('2026-12', 'teacher-1');
        expect(prisma.student.findMany).toHaveBeenCalledWith({
            where: { teacherId: 'teacher-1' },
            select: { id: true },
        });
        expect(prisma.attendance.groupBy).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ teacherId: 'teacher-1' }),
            }),
        );
        expect(prisma.grade.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ teacherId: 'teacher-1' }),
            }),
        );
    });

    it('stores the figures with the teacher id and the month', async () => {
        const prisma = makePrisma();
        prisma.student.findMany.mockResolvedValue([{ id: 's1' }]);
        prisma.attendance.groupBy.mockResolvedValue([]);
        prisma.grade.findMany.mockResolvedValue([
            { studentId: 's1', score: 18, assessment: { maxScore: 20 } },
        ]);
        const result = await makeService(prisma).computeMonth('2026-12', 'teacher-1');
        expect(result.computed).toEqual(['s1']);
        expect(prisma.evaluation.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { studentId_month: { studentId: 's1', month: '2026-12' } },
                create: expect.objectContaining({
                    teacherId: 'teacher-1',
                    attendancePercent: null,
                    averageScore: 90,
                    rating: 'EXCELLENT',
                }),
            }),
        );
    });

    it('skips a student with no grades instead of storing a zero', async () => {
        const prisma = makePrisma();
        prisma.student.findMany.mockResolvedValue([{ id: 's1' }, { id: 's2' }]);
        prisma.attendance.groupBy.mockResolvedValue([]);
        prisma.grade.findMany.mockResolvedValue([
            { studentId: 's2', score: 10, assessment: { maxScore: 20 } },
        ]);
        const result = await makeService(prisma).computeMonth('2026-12', 'teacher-1');
        expect(result.skipped).toEqual(['s1']);
        expect(result.computed).toEqual(['s2']);
        expect(prisma.evaluation.upsert).toHaveBeenCalledTimes(1);
    });

    it('writes nothing when the class has no grades', async () => {
        const prisma = makePrisma();
        prisma.student.findMany.mockResolvedValue([{ id: 's1' }]);
        prisma.attendance.groupBy.mockResolvedValue([]);
        prisma.grade.findMany.mockResolvedValue([]);
        const result = await makeService(prisma).computeMonth('2026-12', 'teacher-1');
        expect(result.computed).toEqual([]);
        expect(prisma.evaluation.upsert).not.toHaveBeenCalled();
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });
});

describe('EvaluationsService.one', () => {
    it('asks for the month with the tenant filter, and 404s when it is missing', async () => {
        const prisma = makePrisma();
        prisma.evaluation.findFirst.mockResolvedValue(null);
        await expect(
            makeService(prisma).one('s1', '2026-12', 'teacher-1'),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(prisma.evaluation.findFirst).toHaveBeenCalledWith({
            where: { studentId: 's1', teacherId: 'teacher-1', month: '2026-12' },
        });
    });
});