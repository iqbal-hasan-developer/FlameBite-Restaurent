const bangladeshPhonePattern = /^(\+?88)?01[3-9]\d{8}$/;

/**
 * Normalizes Bangladesh phone numbers for storage and tracking lookups.
 * Customers may type +88/88 prefixes, but Firestore stores the local 01 format.
 */
export function normalizeBangladeshPhone(phone: string) {
  const trimmedPhone = phone.replace(/\s+/g, "");

  if (trimmedPhone.startsWith("+88")) {
    return trimmedPhone.slice(3);
  }

  if (trimmedPhone.startsWith("88")) {
    return trimmedPhone.slice(2);
  }

  return trimmedPhone;
}

export function isValidBangladeshPhone(phone: string) {
  return bangladeshPhonePattern.test(phone.replace(/\s+/g, ""));
}
