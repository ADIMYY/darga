import { Inject, Injectable } from '@nestjs/common';
import { NOTIFIER } from '../notifications/notifier';
import type { Notifier } from '../notifications/notifier';
import { ReportService } from './report.service';

/**
 * Builds the report and hands it to a Notifier. Nothing routes to this yet:
 * when you add Resend (with a guardianEmail field on Student) or a WhatsApp
 * provider, expose one route that calls send() and write the real Notifier.
*/
@Injectable()
export class ReportDeliveryService {
    constructor(
        private readonly reports: ReportService,
        @Inject(NOTIFIER) private readonly notifier: Notifier,
    ) {}

    async send(studentId: string, month: string, teacherId: string) {
        const report = await this.reports.buildPdf(studentId, month, teacherId);
        
        await this.notifier.sendGuardianReport({
            guardianPhone: report.guardianPhone,
            studentName: report.studentName,
            month,
            filename: report.filename,
            pdf: report.pdf,
        });
        
        return { sent: true, to: report.guardianPhone, file: report.filename };
    }
}