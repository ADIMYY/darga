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

/**
* RFC 5987: the browser reads filename* when it is there, and falls back to
* the plain filename (ASCII) when it is not.
*/
function rfc5987(value: string): string {
    return encodeURIComponent(value).replace(
        /['()*]/g,
        (char) => '%' + char.charCodeAt(0).toString().toUpperCase()
    );
}

/** ASCII-only name for the fallback parameter. */
function asciiFallback(filename: string): string {
    return filename.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');
}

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
            `inline; filename="${asciiFallback(filename)}"; ` + `filename*=UTF-8''${rfc5987(filename)}`,
        );
        res.send(pdf);
    }
}