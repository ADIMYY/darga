import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { RequestUser } from '../auth/decorators/current-user.decorator';
import { TeachersService } from './teachers.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/teachers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class TeachersController {
    constructor(private readonly teacher: TeachersService) {}

    @Get()
    findAll(@CurrentUser() user: RequestUser) {
        return this.teacher.findAll(user);
    }
}
