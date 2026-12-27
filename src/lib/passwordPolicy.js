// Same rule the backend enforces (ca-backend auth.validation.js passwordRule).
export const PASSWORD_RULES = [
  { id: 'length', need: 'at least 8 characters', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'lower', need: 'a lowercase letter', label: 'One lowercase letter (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'upper', need: 'an uppercase letter', label: 'One uppercase letter (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'special', need: 'a special character (e.g. @ # $ ! %)', label: 'One special character (e.g. @ # $ ! %)', test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
];

export const PASSWORD_HINT = 'Min 8 characters, with upper & lowercase letters and a special character';

/** Returns null when the password meets every rule, otherwise a message naming what is missing. */
export function passwordError(pw = '') {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(pw));
  if (!missing.length) return null;
  return `Password needs: ${missing.map((rule) => rule.need).join(', ')}.`;
}
