import { Module } from '@nestjs/common';
import { NoopNotifier } from '../notifications/noop.notifier';
import { NOTIFIER } from '../notifications/notifier';
import { ReportService } from './report.service';
import { ReportsController } from './reports.controller';

@Module({
    controllers: [ReportsController],
    providers: [
        ReportService,
        { provide: NOTIFIER, useClass: NoopNotifier },
    ],
})

export class ReportsModule {}