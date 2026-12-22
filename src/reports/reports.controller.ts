import {
    Controller,
    Get,
    Param,
    Query,
    Res,
    UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MonthQueryDto } from '../common/dto/month-query.dto';
import { ReportService } from './report.service';

@Controller('students')
@UseGuards(JwtAuthGuard)
export class ReportsController {
    constructor(private readonly reports: ReportService) {}

    @Get(':id/report')
    async report(
        @Param('id') id: string,
        @Query() query: MonthQueryDto,
        @CurrentUser() user: RequestUser,
        @Res() res: Response,
    ) {
        const { pdf, filename } = await this.reports.buildPdf(id, query.month, user.id);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `inline; filename="${filename}"`,
        );
        res.send(pdf);
    }
}