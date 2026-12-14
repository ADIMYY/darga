import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { TeachersService } from './teachers.service';

@Controller('admin/teachers')
@UseGuards(JwtAuthGuard)
export class TeachersController {
    constructor(private readonly teacher: TeachersService) {}

    @Get()
    findAll(@CurrentUser() user: RequestUser) {
        return this.teacher.findAll(user);
    }
}
