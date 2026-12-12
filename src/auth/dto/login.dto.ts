import { Transform } from 'class-transformer';
import {
    IsEmail,
    MaxLength,
    MinLength,
    IsString,
} from 'class-validator';

export class LoginDto {
    @IsEmail()
    @Transform(({ value }) => String(value).trim().toLowerCase())
    email!: string;

    @IsString()
    @MinLength(8)
    @MaxLength(72)
    password!: string;
}