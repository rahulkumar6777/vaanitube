import crypto from 'crypto';

export const generateSixDigitCode = () => crypto.randomInt(100000, 1000000).toString();
