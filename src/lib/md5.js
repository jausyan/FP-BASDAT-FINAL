// Simple MD5 implementation
export function md5(string) {
  function k(n) {
    return Math.abs(Math.sin(n)) * 4294967296 | 0;
  }
  let h0 = 1732584193, h1 = 4023233417, h2 = 2562383102, h3 = 271733878;
  const s = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const t = [];
  for (let i = 0; i < 64; i++) t[i] = k(i + 1);
  
  const b = new TextEncoder().encode(string);
  const l = b.length;
  const n = (l + 8 >> 6) + 1 << 4;
  const m = new Uint32Array(n);
  for (let i = 0; i < l; i++) m[i >> 2] |= b[i] << (i % 4 << 3);
  m[l >> 2] |= 128 << (l % 4 << 3);
  m[n - 2] = l << 3;
  
  for (let i = 0; i < n; i += 16) {
    let a = h0, b = h1, c = h2, d = h3;
    for (let j = 0; j < 64; j++) {
      let f, g;
      if (j < 16) { f = (b & c) | (~b & d); g = j; }
      else if (j < 32) { f = (d & b) | (~d & c); g = (5 * j + 1) % 16; }
      else if (j < 48) { f = b ^ c ^ d; g = (3 * j + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * j) % 16; }
      const tmp = d;
      d = c;
      c = b;
      b = b + (a + f + t[j] + m[i + g] << s[j] | a + f + t[j] + m[i + g] >>> 32 - s[j]) | 0;
      a = tmp;
    }
    h0 = h0 + a | 0;
    h1 = h1 + b | 0;
    h2 = h2 + c | 0;
    h3 = h3 + d | 0;
  }
  
  return [h0, h1, h2, h3].map(h => (h >>> 0).toString(16).padStart(8, '0').split('').reverse().join('').match(/../g).reverse().join('')).join('');
}
