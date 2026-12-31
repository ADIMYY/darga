import { computeFigures } from './figures';

describe('computeFigures', () => {
    it('returns null when the month has no grades at all', () => {
        expect(computeFigures([], [])).toBeNull();
        expect(computeFigures([{ status: 'PRESENT', count: 8 }], [])).toBeNull();
    });

    it('leaves attendance null when no day was recorded, and still scores the grades', () => {
        const figures = computeFigures([], [{ score: 18, maxScore: 20 }]);
        expect(figures).toEqual({
            attendancePercent: null,
            averageScore: 90,
            rating: 'EXCELLENT',
        });
    });

    it('counts every status except ABSENT as attended', () => {
        const figures = computeFigures(
            [
                { status: 'PRESENT', count: 10 },
                { status: 'ABSENT', count: 2 },
            ],
            [{ score: 15, maxScore: 20 }],
        );
        expect(figures?.attendancePercent).toBe(83.3);
    });

    it('treats LATE as attended', () => {
        const figures = computeFigures(
            [
                { status: 'LATE', count: 1 },
                { status: 'ABSENT', count: 1 },
            ],
            [{ score: 10, maxScore: 20 }],
        );  
        expect(figures?.attendancePercent).toBe(50);
    });

    it('averages each grade as a percentage of its own assessment', () => {
        // 9/10 and 18/20 are the same result, so the average is 90, not (9+18)/2.
        const figures = computeFigures(
            [],
            [
            { score: 9, maxScore: 10 },
            { score: 18, maxScore: 20 },
            ],
        );
        expect(figures?.averageScore).toBe(90);
    });

    it('rounds the average to one decimal', () => {
        const figures = computeFigures([], [{ score: 1, maxScore: 3 }]);
        expect(figures?.averageScore).toBe(33.3);
    });

    it.each([
        [100, 'EXCELLENT'],
        [90, 'EXCELLENT'],
        [89, 'VERY_GOOD'],
        [80, 'VERY_GOOD'],
        [79, 'GOOD'],
        [65, 'GOOD'],
        [64, 'PASS'],
        [50, 'PASS'],
        [49, 'WEAK'],
        [0, 'WEAK'],
        ])('gives %i%% the rating %s', (percent, rating) => {
        const figures = computeFigures([], [{ score: percent, maxScore: 100 }]);
        expect(figures?.rating).toBe(rating);
    });
});