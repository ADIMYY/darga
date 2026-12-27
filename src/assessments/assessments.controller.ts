import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AssessmentsService } from './assessments.service';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { RecordGradesDto } from './dto/record-grades.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Controller('assessments')
@UseGuards(JwtAuthGuard)
export class AssessmentsController {
    constructor(private readonly assessments: AssessmentsService) {}

    @Post()
    create(@Body() dto: CreateAssessmentDto, @CurrentUser() user: RequestUser) {
        return this.assessments.create(dto, user.id);
    }

    @Get()
    findAll(
        @Query() page: PaginationQueryDto,
        @CurrentUser() user: RequestUser
    ) {
        return this.assessments.findAll(user.id, page);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.assessments.findOne(id, user.id);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.assessments.remove(id, user.id);
    }

    @Get(':id/grades')
    grades(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.assessments.gradesOf(id, user.id);
    }

    @Get(':id/average')
    average(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.assessments.averageOf(id, user.id);
    }

    @Post(':id/grades')
    recordGrades(
        @Param('id') id: string,
        @Body() dto: RecordGradesDto,
        @CurrentUser() user: RequestUser,
    ) {
        return this.assessments.recordGrades(id, dto, user.id);
    }
}
