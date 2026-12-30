var module = {};
function require() {
  const bytes = n => self.crypto.getRandomValues(new Uint8Array(n));
  const hex = n => Array.from(bytes(n), b => b.toString(16).padStart(2, '0')).join('');
  return { randomBytes: n => ({ toString: () => hex(n) }), randomUUID: () => hex(16),
    randomInt: (a, b) => { if (b === undefined) { b = a; a = 0; } return a + self.crypto.getRandomValues(new Uint32Array(1))[0] % (b - a); } };
}
