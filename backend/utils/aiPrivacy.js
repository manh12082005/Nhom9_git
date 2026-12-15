const PII_PATTERNS = [
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    /(?:\+?84|0)(?:[\s().-]*\d){8,10}\b/,
    /\b(?:\+?1[\s().-]*)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/,
    /\b(?:\d[ -]*?){13,19}\b/,
    /(?:địa chỉ|dia chi|address)\s*(?::|là|is)?\s*(?:số nhà\s*)?\d+\b/i,
    /\b\d{1,6}\s+[\p{L}\d .'-]{2,50}\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|đường|phố)\b/iu,
    /\b(?:phường|quận|ward|district|postal code|zip code)\s+[\p{L}\d-]+/iu,
    /(?:số nhà|so nha|street|phường|phuong|quận|quan|postal code|zip code)\s*[:：]/i,
    /(?:tên tôi là|tên mình là|em tên là|anh tên là|chị tên là|my name is)\s+[\p{L}]+(?:\s+[\p{L}]+){0,3}/iu
];

const containsPersonalInformation = (value) =>
    PII_PATTERNS.some((pattern) => pattern.test(value));

module.exports = { containsPersonalInformation };
