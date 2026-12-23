import { Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { monthLabel, monthRange } from '../common/month';
import { monthFigures } from '../evaluations/figures';
import { PrismaService } from '../prisma/prisma.service';
import { renderReport } from './report.template';
import type { ReportData } from './report.template';
import { Browser } from 'puppeteer';

export interface BuiltReport {
    pdf: Buffer;
    filename: string;
    studentName: string;
    guardianPhone: string;
}

@Injectable()
export class ReportService implements OnModuleInit, OnModuleDestroy {
    private browser: Browser | null = null;
    private fontFaceCss: string | null = null;

    constructor(private readonly prisma: PrismaService) {}

    async onModuleInit() {
        // Pay Chromium's cold start once, at boot, not on the first request.
        await this.browserOrLaunch();
    }

    async onModuleDestroy() {
        await this.browser?.close();
        this.browser = null;
    }

    private async browserOrLaunch(): Promise<Browser> {
        if (this.browser?.connected) {
            return this.browser;
        }

        const { default: puppeteer } = await import('puppeteer');

        this.browser = await puppeteer.launch({
            headless: true,
            executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
            args: ['--no-sandbox', '--disable-dev-shm-usage'],
        });

        return this.browser;
    }

    async buildPdf(studentId: string, month: string, teacherId: string): Promise<BuiltReport> {
        const data = await this.dataFor(studentId, month, teacherId);
        const html = renderReport(data);
        const pdf = await this.htmlToPdf(html);

        return {
            pdf,
            filename: `darga-${this.safeName(data.studentCode)}-${month}.pdf`,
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

        const figures = await monthFigures(
            this.prisma,
            studentId,
            teacherId,
            month,
        );

        if (!figures) {
            throw new NotFoundException(
                `No grades recorded for ${month}`,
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
                select: { name: true, subject: { select: { name: true } } },
            }),
        ]);

        return {
            studentName: student.name,
            studentCode: student.code,
            className: student.className,
            guardianPhone: student.phone,
            month,
            monthLabel: monthLabel(month),
            teacherName: teacher?.name ?? '',
            subjectName: teacher?.subject?.name ?? '',
            attendancePercent: figures.attendancePercent,
            averageScore: figures.averageScore,
            rating: figures.rating,
            assessments: grades.map((row) => ({
                title: row.assessment.title,
                date: row.assessment.date,
                maxScore: row.assessment.maxScore,
                score: row.score,
            })),
            fontFaceCss: await this.arabicFont(),
            issuedAt: new Intl.DateTimeFormat('ar-EG-u-nu-latn',{
                timeZone: 'Africa/Cairo',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
            }).format(new Date()),
        };
    }

    private async htmlToPdf(html: string): Promise<Buffer> {
        const browser = await this.browserOrLaunch();
        const page = await browser.newPage();

        try {
            page.setDefaultTimeout(15000);
            await page.setContent(html, { waitUntil: 'load' });
    
            const pdf = await page.pdf({
                format: 'A4',
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: '<span></span>',
                footerTemplate: `
                <div style="width:100%;padding:0 12mm;font-size:8px;color:#8a9aa2;
                            display:flex;justify-content:space-between;
                            font-family:Helvetica,Arial,sans-serif;">
                    <span>Darga</span>
                    <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
                </div>
                `,
                margin: {
                    top: '14mm',
                    bottom: '16mm',
                    left: '12mm',
                    right: '12mm',
                }
            });
    
            return Buffer.from(pdf);
        } finally {
            await page.close();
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

    private safeName(code: string): string {
        const cleaned = code
            .replace(/[\\/:*?"<>|]/g, '')
            .replace(/\s+/g, '-')
            .trim();
        return cleaned.length > 0 ? cleaned : 'student';
    }
}