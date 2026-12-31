import { currentMonth, isMonth, monthLabel, monthRange } from './month';

describe('monthRange', () => {
    it('turns "YYYY-MM" into a half-open UTC range', () => {
        const { start, end } = monthRange('2026-12');
        expect(start.toISOString()).toBe('2026-12-01T00:00:00.000Z');
        expect(end.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    });
    
    it('starts a month at 00:00 UTC, not at local midnight', () => {
        const { start } = monthRange('2026-01');
        expect(start.getUTCDate()).toBe(1);
        expect(start.getUTCHours()).toBe(0);
    });
    
    it('keeps the last day of the month inside the range and the first day of the next one outside', () => {
        const { start, end } = monthRange('2026-02');
        expect(start <= new Date('2026-02-28T23:59:59.000Z')).toBe(true);
        expect(end <= new Date('2026-03-01T00:00:00.000Z')).toBe(true);
        expect(end > new Date('2026-02-28T23:59:59.000Z')).toBe(true);
    });
});

describe('isMonth', () => {
    it.each(['2026-01', '2026-09', '2026-12'])('accepts %s', (value) => {
        expect(isMonth(value)).toBe(true);
    });
    
    it.each(['2026-13', '2026-00', '2026-1', '26-12', '2026-12-01', '', 'december'])(
        'rejects %s',
        (value) => {
            expect(isMonth(value)).toBe(false);
        },
    );
});

describe('monthLabel', () => {
    it('adds the Arabic month name in front of the year', () => {
        const label = monthLabel('2026-12');
        expect(label).not.toBe('2026-12');
        expect(label.endsWith('2026')).toBe(true);
    });
    
    it('returns the input unchanged when it is not a month', () => {
        expect(monthLabel('bad')).toBe('bad');
    });
});

describe('currentMonth', () => {
    it('reads the month in Cairo, not in UTC', () => {
        // 22:30 UTC on 31 Dec is already 00:30 on 1 Jan in Cairo.
        expect(currentMonth(new Date('2026-12-31T22:30:00.000Z'))).toBe('2027-01');
    });

    it('stays on the same day while Cairo is still in the old month', () => {
        // 20:00 UTC on 31 Dec is 22:00 in Cairo: still December.
        expect(currentMonth(new Date('2026-12-31T20:00:00.000Z'))).toBe('2026-12');
    });
});