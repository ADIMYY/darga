export function normalizeEgyptianPhone(raw: unknown) : unknown {
    if(typeof raw !== 'string') return raw;

    const latin = raw
        .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
    
        const digits = latin.replace(/[\s\-().]/g, '');

        if(digits.startsWith('+20')) return digits;
        if(digits.startsWith('0020')) return '+' + digits.slice(2);
        if(digits.startsWith('20') && digits.length === 12) return '+' + digits;
        if(digits.startsWith('0') && digits.length === 11) return '+20' + digits.slice(1);
        if(digits.startsWith('1') && digits.length === 10) return '+20' + digits;
        return digits;
}