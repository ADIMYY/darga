import { IsDateString } from 'class-validator';

export class DayQueryDto {
    @IsDateString({ strict: true }, { message: 'date must look like 2026-12-16' })
    date!: string;
}