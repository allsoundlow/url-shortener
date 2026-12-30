import { hash, randomBytes } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const BASE = BigInt(ALPHABET.length);

// The random salt gives a new code on every call, even for the same URL.
export function generateShortCode(longUrl: string, length: number): string {
  const salt = randomBytes(16).toString('hex');
  return toBase62(hash('sha256', salt + longUrl, 'hex'), length);

  
}

// Lowest digits come first: they are evenly distributed, while the highest digit is not.
function toBase62(hex: string, length: number): string {
  let rest = BigInt(`0x${hex}`);
  let code = '';
  while (code.length < length) {
    code += ALPHABET.charAt(Number(rest % BASE));
    rest /= BASE;
  }
  return code;
}
