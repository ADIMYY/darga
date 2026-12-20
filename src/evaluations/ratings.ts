import { EvaluationRating } from '../generated/prisma/client';

// A starting point, not a law. Change the numbers here and every month
// computed after that uses the new scale.
export const RATING_THRESHOLDS: ReadonlyArray<{
    min: number;
    rating: EvaluationRating;
}> = [
    { min: 90, rating: 'EXCELLENT' },
    { min: 80, rating: 'VERY_GOOD' },
    { min: 65, rating: 'GOOD' },
    { min: 50, rating: 'PASS' },
    { min: 0, rating: 'WEAK' },
];

export function ratingFor(percent: number): EvaluationRating {
    const hit = RATING_THRESHOLDS.find((row) => percent >= row.min);
    return hit ? hit.rating : 'WEAK';
}

export const RATING_LABELS: Record<EvaluationRating, string> = {
    EXCELLENT: 'اﻣﺘﻴﺎز',
    VERY_GOOD: 'ﺟﻴﺪ ﺟﺪا',
    GOOD: 'ﺟﻴﺪ',
    PASS: 'ﻣﻘﺒﻮل',
    WEAK: 'ﺿﻌﻴﻒ',
};