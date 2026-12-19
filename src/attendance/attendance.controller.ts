import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DayQueryDto } from '../common/dto/day-query.dto';
import { MonthQueryDto } from '../common/dto/month-query.dto'
import { AttendanceService } from './attendance.service';
import { RecordAttendanceDto } from './dto/record-attendance.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class AttendanceController {
    constructor(private readonly attendance: AttendanceService) {}

    @Post('attendance')
    record(@Body() dto: RecordAttendanceDto, @CurrentUser() user: RequestUser) {
        return this.attendance.record(dto, user.id);
    }

    @Get('attendance')
    byDay(@Query() query: DayQueryDto, @CurrentUser() user: RequestUser) {
        return this.attendance.byDay(query.date, user.id);
    }

    @Get('students/:id/attendance')
    byStudent(
        @Param('id') id: string,
        @Query() query: MonthQueryDto,
        @CurrentUser() user: RequestUser,
    ) {
        return this.attendance.byStudent(id, query.month, user.id);
    }
}