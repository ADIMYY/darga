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

const ARABIC_MONTHS = [
    'ﻳﻨﺎﻳﺮ',
    'ﻓﺒﺮاﻳﺮ',
    'ﻣﺎرس',
    'أﺑﺮﻳﻞ',
    'ﻣﺎﻳﻮ',
    'ﻳﻮﻧﻴﻮ',
    'ﻳﻮﻟﻴﻮ',
    'أﻏﺴﻄﺲ',
    'ﺳﺒﺘﻤﺒﺮ',
    'أﻛﺘﻮﺑﺮ',
    'ﻧﻮﻓﻤﺒﺮ',
    'دﻳﺴﻤﺒﺮ',
];

export function  monthLabel(month: string): string {
    const [year, monthNumber] = month.split('-').map(Number);

    if (!Number.isInteger(year) || !Number.isInteger(monthNumber)) {
        return month;
    }

    const name = ARABIC_MONTHS[monthNumber - 1];
    
    return name ? `${name} ${year}` : month;
}

/** "2026-12" for right now in Cairo, not in UTC. */
export function currentMonth(now: Date = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
    }).format(now);
}