import { Transform } from 'class-transformer';
import {
    IsEmail,
    IsNotEmpty,
    MaxLength,
    MinLength,
    IsString,
    Length,
} from 'class-validator';

export class RegisterDto {
    @IsString()
    @Length(2, 60)
    name!: string;

    @IsEmail()
    @Transform(({ value }) => String(value).trim().toLowerCase())
    email!: string;

    @IsString()
    @MinLength(8)
    @MaxLength(72)
    password!: string;

    @IsString()
    @Length(2, 60)
    subjectName!: string;

    @IsString()
    @IsNotEmpty()
    inviteCode!: string;
}

// symbol (!) => stand of "I will set a val to this prop. in another time"