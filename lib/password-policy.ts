// bcrypt only uses the first 72 UTF-8 bytes. Reject truncation when setting a
// password, while leaving verification compatible with existing credentials.
export function isValidNewPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 12 && new TextEncoder().encode(value).length <= 72;
}

export const PASSWORD_REQUIREMENTS = 'Password must contain at least 12 characters and at most 72 UTF-8 bytes.';
