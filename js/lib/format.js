export function formatAmount(value) {
  const digits = String(value).replace(/[^0-9]/g, "");
  if (digits === "") return "";
  return Number(digits).toLocaleString("en-US");
}

// Transaction numbers are shown as 001, 002, ...
export function formatTxNo(no) {
  return String(no).padStart(3, "0");
}
