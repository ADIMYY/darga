import { PartialType } from '@nestjs/mapped-types';
import { CreateStudentDto } from './create-student.dto';

/**
* Same fields, all optional. One source of truth for the rules: change
* CreateStudentDto and the update rules follow.
*/
// PartialType => this add (@isOptional) atuo
export class UpdateStudentDto extends PartialType(CreateStudentDto) {}