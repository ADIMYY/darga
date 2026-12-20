import { Matches } from 'class-validator';
import { MONTH_PATTERN } from '../../common/month';

export class ComputeMonthDto {
    @Matches(MONTH_PATTERN, { message: 'month must look like 2026-12' })
    month!: string;
}