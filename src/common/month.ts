export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
/**
* A month is stored as "YYYY-MM". This turns it into the half-open range
* [first day of the month, first day of the next month) in UTC, which is how
* Prisma reads and writes a `@db.Date` column.
*/
export function monthRange(month: string): { start: Date; end: Date } {
    const [year, monthNumber] = month.split('-').map(Number);
    return {
        start: new Date(Date.UTC(year, monthNumber - 1, 1)),
        end: new Date(Date.UTC(year, monthNumber, 1)),
    };
}

export function isMonth(value: string): boolean {
    return MONTH_PATTERN.test(value);
}