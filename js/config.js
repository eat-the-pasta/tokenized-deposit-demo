import { ACCOUNTS } from "./constants.js";

// Values from demo-config.js (loaded as a classic script before the modules).
const raw = window.DEMO_CONFIG || {};

// Fallbacks for anything demo-config.js leaves out. Only this file knows them.
const DEFAULT_BALANCES = { A: 1000, B: 500, C: 0 };
const DEFAULT_REGISTERED = ["A", "B"];
const DEFAULT_BANK_REVIEW_THRESHOLD = 500;

function balancesFor(kind) {
  const source = (raw.initialBalances || {})[kind] || {};
  return Object.fromEntries(
    ACCOUNTS.map((account) => [
      account,
      Number(source[account] ?? DEFAULT_BALANCES[account]),
    ]),
  );
}

export const settings = {
  initialBalances: { plain: balancesFor("plain"), gated: balancesFor("gated") },
  initialRegistered: Array.isArray(raw.initialRegistered)
    ? raw.initialRegistered.filter((account) => ACCOUNTS.includes(account))
    : DEFAULT_REGISTERED,
  bankReviewThreshold: Number(
    raw.bankReviewThreshold ?? DEFAULT_BANK_REVIEW_THRESHOLD,
  ),
};

const transactions = raw.transactions || {};

export function explorerUrl(signature) {
  return `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`;
}

export function configuredSignature(key) {
  const value = transactions[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
