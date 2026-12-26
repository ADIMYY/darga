import { 
    IsDateString, 
    IsNumber,
    IsPositive,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';

export class CreateAssessmentDto {
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    title!: string;

    // Date only, on time and no timezone: the column is @db.Date.
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/,{
        message: 'date must be like 2026-12-05',
    })
    date!: string;

    @IsNumber()
    @IsPositive()
    maxScore!: number;
}