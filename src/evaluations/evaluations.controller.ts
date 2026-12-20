import {
    Controller,
    Body,
    Get,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ComputeMonthDto } from './dto/compute-month.dto';
import { EvaluationsService } from './evaluations.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class EvaluationsController {
    constructor(private readonly evaluations: EvaluationsService) {}

    @Post('evaluations/compute')
    compute(@Body() dto: ComputeMonthDto, @CurrentUser() user: RequestUser) {
        return this.evaluations.computeMonth(dto.month, user.id);
    }

    @Get('students/:id/evaluations')
    list(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.evaluations.listForStudent(id, user.id);
    }

    @Get('students/:id/evaluations/:month')
    one(
        @Param('id') id: string, 
        @Param('month') month: string,
        @CurrentUser() user: RequestUser,
    ) {
        return this.evaluations.one(id, month, user.id);
    }
}