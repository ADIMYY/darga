import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsNumber,
    IsString,
    Min,
    ValidateNested,
} from 'class-validator';

export class GradeRowDto {
    @IsString()
    studentId!: string;

    @IsNumber()
    @Min(0)
    score!: number;
}

export class RecordGradesDto {
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(200)
    @ValidateNested({ each: true })
    @Type(() => GradeRowDto)
    grades!: GradeRowDto[];
}