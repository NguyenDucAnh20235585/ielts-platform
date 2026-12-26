/**
 * Relative R2 object key shared by admin forms and API validation.
 * Preserve the original key: do not encode or normalize it here.
 */
export function isValidObjectKey(value: string): boolean {
  if (
    value.length === 0 ||
    value.length > 500 ||
    value.trim() !== value ||
    value.includes("\\") ||
    /^[a-z][a-z0-9+.-]*:/i.test(value)
  ) {
    return false;
  }

  // Reject control characters and malformed Unicode.
  for (const char of value) {
    const code = char.codePointAt(0)!;

    if (
      code < 32 ||
      (code >= 127 && code <= 159) ||
      (code >= 0xd800 && code <= 0xdfff) ||
      code === 0x2028 ||
      code === 0x2029
    ) {
      return false;
    }
  }

  // Reject absolute paths, empty segments and traversal.
  return value.split("/").every((segment) =>
    segment.trim().length > 0 &&
    segment !== "." &&
    segment !== ".."
  );
}
