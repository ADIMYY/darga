import { EvaluationRating } from '../generated/prisma/client';
import { RATING_LABELS } from '../evaluations/ratings';

export interface ReportAssessment {
    title: string;
    date: Date;
    maxScore: number;
    score: number;
}

export interface ReportData {
    studentName: string;
    studentCode: string;
    className: string;
    month: string;
    monthLabel: string;
    teacherName: string;
    subjectName: string;
    attendancePercent: number | null;
    averageScore: number;
    rating: EvaluationRating;
    assessments: ReportAssessment[];
    fontFaceCss: string;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatDate(date: Date): string {
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${date.getUTCFullYear()}`;
}

function attendanceText(v: number | null): string {
    if (v === null) return 'لا يوجد سجل';

    return v + '%';
}

function percent(score: number, maxScore: number): string {
    return `${Math.round((score / maxScore) * 1000) / 10}%`;
}

export function renderReport(data: ReportData): string {
    const rows = data.assessments
        .map(
            (row, index) => `
            <tr>
                <td>${index + 1}</td>
                <td class="name">${escapeHtml(row.title)}</td>
                <td>${formatDate(row.date)}</td>
                <td><span dir="ltr" style="unicode-bidi:isolate">${row.score} / ${row.maxScore}</span></td>
                <td><span dir="ltr" style="unicode-bidi:isolate">${percent(row.score, row.maxScore)}</span></td>
            </tr>`,
        ).join('');

    return `<!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
<meta charset="utf-8" />
<style>
    ${data.fontFaceCss}
    * { box-sizing: border-box; }
    body {
        font-family: 'DargaArabic', 'Noto Kufi Arabic', 'DejaVu Sans', sans-serif;
        margin: 0;
        color: #1d232b;
        font-size: 12pt;
    }
    header {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        border-bottom: 3px solid #14614f;
        padding-bottom: 10px;
    }
    .brand { font-size: 22pt; font-weight: 700; color: #14614f; }
    .brand span { display: block; font-size: 9pt; font-weight: 400; color: #5a6b74; }
    .meta { text-align: left; font-size: 9.5pt; color: #5a6b74; }
    h1 { font-size: 15pt; margin: 22px 0 12px; }
    .grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        margin-bottom: 18px;
    }
    .card {
        border: 1px solid #d8e0e4;
        border-radius: 6px;
        padding: 10px 12px;
        background: #f7faf9;
    }
    .card .label { font-size: 8.5pt; color: #5a6b74; margin-bottom: 4px; }
    .card .value { font-size: 14pt; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5pt; }
    th, td { border-bottom: 1px solid #e3e9ec; padding: 7px 6px; text-align: right; }
    th { background: #eef4f2; font-size: 9.5pt; color: #2b3a42; }
    td.name { font-weight: 600; }
    .summary {
        margin-top: 16px;
        display: flex;
        gap: 10px;
        align-items: stretch;
    }
    .summary .card { flex: 1; }
    .rating { background: #14614f; border-color: #14614f; }
    .rating .label { color: #bfe0d6; }
    .rating .value { color: #ffffff; font-size: 18pt; }
    footer {
        margin-top: 24px;
        border-top: 1px solid #e3e9ec;
        padding-top: 8px;
        font-size: 8.5pt;
        color: #8a9aa2;
        display: flex;
        justify-content: space-between;
    }
</style>
</head>
<body>
<header>
        <div class="brand">Darga<span>ﺗﻘﺮﻳﺮ اﻟﻄﺎﻟﺐ اﻟﺸﻬﺮي</span></div>
        <div class="meta">
            ${escapeHtml(data.teacherName)} — ${escapeHtml(data.subjectName)}<br />
            شهر ${escapeHtml(data.monthLabel)}
        </div>
    </header>

    <h1>${escapeHtml(data.studentName)} <span style="font-size:11pt;color:#5a6b74">
    (${escapeHtml(data.studentCode)} — ${escapeHtml(data.className)})</span></h1>

    <div class="grid">
        <div class="card">
            <div class="label">ﻧﺴﺒﺔ اﻟﺤﻀﻮر</div>
            <div class="value">${attendanceText(data.attendancePercent)}</div>
        </div>
        <div class="card">
            <div class="label">ﻋﺪد اﻟﺘﻘﻴﻴﻤﺎت</div>
            <div class="value">${data.assessments.length}</div>
        </div>
        <div class="card">
            <div class="label">اﻟﻤﺘﻮﺳﻂ</div>
            <div class="value">${data.averageScore}%</div>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th style="width:34px">#</th>
                <th>اﻟﺘﻘﻴﻴﻢ</th>
                <th style="width:110px">اﻟﺘﺎرﻳﺦ</th>
                <th style="width:110px">اﻟﺪرﺟﺔ</th>
                <th style="width:80px">اﻟﻨﺴﺒﺔ</th>
            </tr>
        </thead>
        <tbody>${rows}
        </tbody>
    </table>

    <div class="summary">
        <div class="card">
            <div class="label">اﻟﻤﺘﻮﺳﻂ اﻟﻌﺎم</div>
            <div class="value">${data.averageScore}%</div>
        </div>
        <div class="card rating">
            <div class="label">اﻟﺘﻘﺪﻳﺮ</div>
            <div class="value">${RATING_LABELS[data.rating]}</div>
        </div>
    </div>

    <footer>
        <span>Darga — ﺗﻘﺮﻳﺮ آﻟﻲ</span>
        <span>${escapeHtml(data.monthLabel)}</span>
    </footer>
    </body>
</html>
    `;
}