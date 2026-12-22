import { Injectable } from '@nestjs/common';
import { GuardianReportMessage, Notifier } from './notifier';

@Injectable()
export class NoopNotifier implements Notifier {
    async sendGuardianReport(message: GuardianReportMessage): Promise<void> {
        console.log(`[noop notifier] report for ${message.studentName} (${message.month}) -> ${message.guardianPhone}`);
    }
}