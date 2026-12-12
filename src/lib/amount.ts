// Digits with up to 2 decimals; "." or "," as the decimal mark. Thousands
// separators are rejected instead of guessed ("50,000" would be ambiguous).
export const AMOUNT_PATTERN = /^\d{1,12}([.,]\d{1,2})?$/;

export const AMOUNT_FORMAT_MESSAGE =
  "Enter a number like 50000 or 50000.50, without separators.";

/** Converts a string that matches `AMOUNT_PATTERN` to a number. */
export const parseAmount = (value: string) => Number(value.replace(",", "."));
