import { Module } from '@nestjs/common';
import { AssessmentsModule } from '../assessments/assessments.module';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';

@Module({
  imports: [AssessmentsModule], 
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [StudentsService],
})

export class StudentsModule {}
