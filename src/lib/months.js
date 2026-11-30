/**
 * Simple helpers for Billing Months (format: "YYYY-MM", e.g., "2026-11").
 * Easy to edit if you want more past or future months in the dropdown.
 */

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Returns current month in "YYYY-MM" format (e.g., "2026-12").
 */
export function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Converts "2026-11" into "November 2026".
 */
export function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) {
    return monthKey || "";
  }
  const [yearStr, monthStr] = monthKey.split("-");
  const monthIndex = Number(monthStr) - 1;
  const monthName = MONTH_NAMES[monthIndex] || monthStr;
  return `${monthName} ${yearStr}`;
}

/**
 * Builds a clean dropdown list of months (6 months back to 12 months ahead).
 */
export function getMonthOptions(centerDate = new Date()) {
  const options = [];
  const baseYear = centerDate.getFullYear();
  const baseMonth = centerDate.getMonth();

  for (let offset = -6; offset <= 12; offset++) {
    const d = new Date(baseYear, baseMonth + offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    options.push({
      value: key,
      label: formatMonthLabel(key),
    });
  }

  return options;
}
