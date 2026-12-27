import { 
    Controller,
    Body,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    UseGuards,
    Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AssessmentsService } from '../assessments/assessments.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentsService } from './students.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@UseGuards(JwtAuthGuard)
@Controller('students')
export class StudentsController {
    constructor(
        private readonly student: StudentsService,
        private readonly assessments: AssessmentsService,
    ) {}

    @Get()
    findAll(@CurrentUser() user: RequestUser) {
        return this.student.findAll(user.id);
    }

    @Post()
    create(@Body() dto: CreateStudentDto, @CurrentUser() user: RequestUser) {
        return this.student.create(dto, user.id);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.student.findOne(id, user.id);
    }
    
    @Get(':id/grades')
    grades(
        @Param('id') id: string, 
        @Query() page: PaginationQueryDto,
        @CurrentUser() user: RequestUser) {
        return this.assessments.historyOf(id, user.id, page);
    }

    @Patch(':id')
    update(
        @Param('id') id: string,
        @Body() dto: UpdateStudentDto,
        @CurrentUser() user: RequestUser,
    ) {
        return this.student.update(id, dto, user.id);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
        return this.student.remove(id, user.id);
    }
}