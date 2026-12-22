import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { monthFigures } from './figures';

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
            const figures = await monthFigures(
                this.prisma,
                student.id,
                teacherId,
                month,
            );

            if (!figures) {
                skipped.push(student.id);
                continue;
            }
            
            await this.prisma.evaluation.upsert({
                where: { studentId_month: { studentId: student.id, month } },
                create: { studentId: student.id, teacherId, month, ...figures },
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