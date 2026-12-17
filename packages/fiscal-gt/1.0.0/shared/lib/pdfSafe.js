export function pdfSafe(s) {
    return String(s ?? '')
        .replace(/→/g, '->')
        .replace(/←/g, '<-')
        .replace(/[≈≃≅]/g, '~')
        .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')
        .replace(/[\u{2600}-\u{27BF}]/gu, '')
        .replace(/[\u{2B00}-\u{2BFF}]/gu, '')
        .replace(/[\u{2190}-\u{21FF}]/gu, '')
        .replace(/[\u{FE00}-\u{FE0F}\u{200D}\u{20E3}]/gu, '')
        .replace(/[\u{E000}-\u{F8FF}]/gu, '')
        .replace(/\uFFFD/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}
