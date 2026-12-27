import { Injectable, Logger } from '@nestjs/common';
import { GuardianReportMessage, Notifier } from './notifier';

@Injectable()
export class NoopNotifier implements Notifier {
    private readonly logger = new Logger(NoopNotifier.name);

    async sendGuardianReport(message: GuardianReportMessage): Promise<void> {
        // No phone number here: server logs are readable by anyone with access
        // to the host, and a guardian's number is personal data.
        this.logger.log(
            `Report ready for ${message.studentName} (${message.month}), ${message.pdf.length} bytes`,
        );
    }
}