import { Injectable, NotFoundException } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { monthRange } from '../common/month';
import { PrismaService } from '../prisma/prisma.service';
import { renderReport } from './report.template';
import type { ReportData } from './report.template';

export interface BuiltReport {
    pdf: Buffer;
    filename: string;
    studentName: string;
    guardianPhone: string;
}

@Injectable()
export class ReportService {
    private fontFaceCss: string | null = null;

    constructor(private readonly prisma: PrismaService) {}

    async buildPdf(studentId: string, month: string, teacherId: string): Promise<BuiltReport> {
        const data = await this.dataFor(studentId, month, teacherId);
        const html = renderReport(data);
        const pdf = await this.htmlToPdf(html);

        return {
            pdf,
            filename: `darga-${data.studentCode}-${month}.pdf`,
            studentName: data.studentName,
            guardianPhone: data.guardianPhone,
        };
    }

    private async dataFor(
        studentId: string, 
        month: string, 
        teacherId: string
    ): Promise<ReportData & { guardianPhone: string }> {
        const student = await this.prisma.student.findFirst({
            where: { id: studentId, teacherId },
            select: {
                id: true,
                name: true,
                code: true,
                className: true,
                phone: true,
            },
        });

        if (!student) {
            throw new NotFoundException('Student not found');
        }

        const evaluation = await this.prisma.evaluation.findFirst({
            where: { studentId, teacherId, month },
            select: {
                attendancePercent: true,
                averageScore: true,
                rating: true,
            },
        });

        if (!evaluation) {
            throw new NotFoundException(
                `No evaluation for ${month}. Run POST /evaluations/compute first`,
            );
        }

        const { start, end } = monthRange(month);

        const [grades, teacher] = await Promise.all([
            this.prisma.grade.findMany({
                where: { 
                    studentId, 
                    teacherId, 
                    assessment: { date: { gte: start, lt: end } },
                },
                orderBy: { assessment: { date: 'asc' } },
                select: {
                    score: true,
                    assessment: {
                        select: { title: true, maxScore: true, date: true },
                    },
                },
            }),
            this.prisma.user.findUnique({
                where: { id: teacherId },
                select: { name: true, subject: { select: { name: true} } },
            }),
        ]);

        return {
            studentName: student.name,
            studentCode: student.code,
            className: student.className,
            guardianPhone: student.phone,
            month,
            teacherName: teacher?.name ?? '',
            subjectName: teacher?.subject?.name ?? '',
            attendancePercent: evaluation.attendancePercent,
            averageScore: evaluation.averageScore,
            rating: evaluation.rating,
            assessments: grades.map((row) => ({
                title: row.assessment.title,
                date: row.assessment.date,
                maxScore: row.assessment.maxScore,
                score: row.score,
            })),
            fontFaceCss: await this.arabicFont(),
        };
    }

    private async htmlToPdf(html: string): Promise<Buffer> {
        // puppeteer v25 is ESM only; a dynamic import works whether the package
        // you install ships CommonJS or ESM.
        const { default: puppeteer } = await import('puppeteer');

        const browser = await puppeteer.launch({
            headless: true,
            executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
            args: ['--no-sandbox', '--disable-dev-shm-usage'],
        });

        try {
            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: 'load' });

            const pdf = await page.pdf({
                format: 'A4',
                printBackground: true,
                margin: {
                    top: '14mm',
                    bottom: '14mm',
                    left: '12mm',
                    right: '12mm',
                },
            });

            return Buffer.from(pdf);
        } finally {
            await browser.close();
        }
    }

    private async arabicFont(): Promise<string> {
        if (this.fontFaceCss !== null) {
            return this.fontFaceCss;
        }

        try {
            const path = join(
                process.cwd(),
                'assets',
                'fonts',
                'NotoKufiArabic-Regular.ttf',
            );
            const base64 = (await readFile(path)).toString('base64');
            this.fontFaceCss = `@font-face { font-family: 'DargaArabic'; src: url(data:font/ttf;base64,${base64}) format('truetype'); font-weight: 400; }`;
        } catch {
            // No font file committed yet: fall back to whatever the host has.
            this.fontFaceCss = '';
        }

        return this.fontFaceCss;
    }
}