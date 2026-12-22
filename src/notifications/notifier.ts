export const NOTIFIER = 'NOTIFIER';

export interface GuardianReportMessage {
    guardianPhone: string;
    studentName: string;
    month: string;
    filename: string;
    pdf: Buffer;
}

export interface Notifier {
    sendGuardianReport(message: GuardianReportMessage): Promise<void>;
}