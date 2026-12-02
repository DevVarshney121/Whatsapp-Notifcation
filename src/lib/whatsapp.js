/**
 * WhatsApp message formatting and link helpers.
 * No third-party paid API needed — uses official wa.me / whatsapp:// links.
 */

/**
 * Cleans any phone number format into digits ready for WhatsApp:
 * - "9876543210"      -> "919876543210" (default India +91)
 * - "098765 43210"    -> "919876543210"
 * - "+91 98765-43210" -> "919876543210"
 * - "+1 415 555 1234" -> "14155551234"
 */
export function cleanPhoneNumber(rawPhone) {
  const trimmed = String(rawPhone || "").trim();
  const hasExplicitCountryPlus = trimmed.startsWith("+");
  const digitsOnly = trimmed.replace(/\D/g, "");

  if (!digitsOnly) return "";

  if (hasExplicitCountryPlus) {
    return digitsOnly;
  }

  // Indian 10-digit mobile number
  if (digitsOnly.length === 10) {
    return `91${digitsOnly}`;
  }

  // Leading 0 + 10-digit Indian mobile number (e.g., 09876543210)
  if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    return `91${digitsOnly.slice(1)}`;
  }

  return digitsOnly;
}

/**
 * Formats a final personalized WhatsApp message for one student.
 * Supports:
 * - {name}  -> Student's Name
 * - {room}  -> Room No. (or "PG")
 * - {fee}   -> Monthly Fee (e.g., "₹8,500")
 * - {month} -> Month Label (e.g., "November 2026")
 * - {link}  -> Form / Payment Link
 */
export function buildPersonalizedMessage({
  student,
  defaultTemplate,
  customText,
  monthLabel = "",
  formLink = "",
  attachLink = false,
  autoPrefixName = true,
  pgName = "The Elite Stay PG",
}) {
  const studentName = (student?.name || "Student").trim();
  const roomNo = (student?.room_no || "").trim() || "-";
  const feeNum =
    student?.fee_status === "paid"
      ? Number(student?.amount_paid) || Number(student?.monthly_fee) || 0
      : Number(student?.monthly_fee || 0);
  const feeText =
    feeNum > 0
      ? `₹${feeNum.toLocaleString("en-IN")}`
      : student?.fee_status === "paid"
      ? "paid"
      : "pending";
  const cleanLink = (formLink || "").trim();

  // If this student has an individual custom message, use it; otherwise use the saved default template
  const rawBase =
    customText && customText.trim().length > 0
      ? customText.trim()
      : (defaultTemplate || "").trim();

  let message = rawBase
    .replace(/\{name\}/gi, studentName)
    .replace(/\{room\}/gi, roomNo)
    .replace(/\{fee\}/gi, feeText)
    .replace(/\{month\}/gi, monthLabel)
    .replace(/\{pg\}/gi, pgName)
    .replace(/\{link\}/gi, cleanLink);

  // Guarantee student's name appears at the top if autoPrefixName is ON and not already mentioned
  if (autoPrefixName && studentName) {
    const firstWord = studentName.split(/\s+/)[0].toLowerCase();
    const lowerMsg = message.toLowerCase();
    if (!lowerMsg.includes(studentName.toLowerCase()) && !lowerMsg.includes(firstWord)) {
      message = `Hello ${studentName},\n\n${message}`;
    }
  }

  // Attach clickable Form / Payment link at the end if enabled and not already included
  if (attachLink && cleanLink && !message.includes(cleanLink)) {
    message = `${message}\n\n🔗 Form / Link:\n${cleanLink}`;
  }

  return message.trim();
}

/**
 * Generates the WhatsApp launch URL.
 * - mode === "desktop": opens directly in Windows/Mac WhatsApp Desktop App (fastest!)
 * - mode === "web":     opens in WhatsApp Web (wa.me)
 */
export function buildWhatsAppUrl(rawPhone, messageText, mode = "web") {
  const phone = cleanPhoneNumber(rawPhone);
  const encodedText = encodeURIComponent(messageText || "");

  if (!phone) return "";

  if (mode === "desktop") {
    return `whatsapp://send?phone=${phone}&text=${encodedText}`;
  }

  return `https://wa.me/${phone}?text=${encodedText}`;
}
