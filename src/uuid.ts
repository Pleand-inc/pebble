export function newUuid() {
  const digits = Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
  const variant = (
    (Number.parseInt(digits.slice(16, 17), 16) % 4) +
    8
  ).toString(16);
  return [
    digits.slice(0, 8),
    digits.slice(8, 12),
    `4${digits.slice(13, 16)}` as const,
    `${variant}${digits.slice(17, 20)}` as const,
    digits.slice(20),
  ].join("-");
}
