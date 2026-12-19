import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsDateString,
    IsEnum,
    IsString,
    ValidateNested,
} from 'class-validator';
import { AttendanceStatus } from '../../generated/prisma/client';

export class AttendanceRowDto {
    @IsString()
    studentId!: string;

    @IsEnum(AttendanceStatus)
    status!: AttendanceStatus;

    @IsDateString({ strict: true }, { message: 'date must look like 2026-12-06' })
    date!: string;
}

export class RecordAttendanceDto {
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(500)
    @ValidateNested({ each: true })
    @Type(() => AttendanceRowDto)
    records!: AttendanceRowDto[];
}