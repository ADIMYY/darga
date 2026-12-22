import { Module } from '@nestjs/common';
import { NoopNotifier } from '../notifications/noop.notifier';
import { NOTIFIER } from '../notifications/notifier';
import { ReportDeliveryService } from './report-delivery.service';
import { ReportService } from './report.service';
import { ReportsController } from './reports.controller';

@Module({
    controllers: [ReportsController],
    providers: [
        ReportService,
        ReportDeliveryService,
        { provide: NOTIFIER, useClass: NoopNotifier },
    ],
})

export class ReportsModule {}