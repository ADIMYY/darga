import { Transform } from 'class-transformer';
import {
    IsString,
    IsNotEmpty,
    Length,
    Matches,
    IsOptional
} from 'class-validator';
import { normalizeEgyptianPhone } from './phone';

export class UpdateStudentDto {
    @IsOptional()
    @IsString()
    @Length(2, 100)
    @Transform(({ value }) => 
        typeof value === 'string' ? value.trim() : value)
    name!: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @Length(1, 30)
    @Transform(({ value }) => 
        typeof value === 'string' ? value.trim() : value)
    code!: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @Length(1, 50)
    @Transform(({ value }) => 
        typeof value === 'string' ? value.trim() : value)
    className!: string;

    @IsOptional()
    @IsString()
    @Transform(({ value }) => normalizeEgyptianPhone(value))
    @Matches(/^\+201[0125]\d{8}$/, {
        message: 'Phone must be an Egyptian mobile in E.164, e.g. +201012345678',
    })
    phone!: string;
}