export const REGEX = {
  /** RFC-5322 practical email validation */
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,

  /** At least 8 chars, 1 uppercase, 1 lowercase, 1 number (special chars allowed) */
  STRONG_PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/,

  /** 6-digit numeric OTP code */
  OTP_CODE: /^\d{6}$/,

  /** Strict YYYY-MM-DD ISO date */
  ISO_DATE: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,

  /** Positive currency amount with up to 2 decimal places */
  CURRENCY_AMOUNT: /^(?!0+(\.0{1,2})?$)\d{1,8}(\.\d{1,2})?$/,

  /** Safe human-readable name/title (blocks angle brackets & control chars) */
  SAFE_TEXT: /^[^<>`{}\x00-\x1F\x7F]+$/,

  /** Standard UUID v4 */
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
