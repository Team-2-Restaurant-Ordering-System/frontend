export const PASSWORD_HINT =
  'At least 12 characters, no more than 20 characters. Uppercase letters, lowercase letters, numbers, and symbols.'

export const isStrongPassword = (p) =>
  typeof p === 'string' && p.length >= 12 && p.length <= 20 &&
  /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p)
