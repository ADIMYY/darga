import { 
    IsString, 
    MinLength, 
    MaxLength, 
    IsDateString, 
    IsPositive, 
    IsNumber 
} from 'class-validator';

export class CreateAssessmentDto {
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    title!: string;

    @IsDateString({ strict: true })
    date!: string;

    @IsNumber()
    @IsPositive()
    maxScore!: number;
}