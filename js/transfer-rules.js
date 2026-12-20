import { MODE, STATUS } from "./constants.js";

// The plain scenario has no allowlist; the other two do.
export function hasAllowlist(mode) {
  return mode !== MODE.PLAIN;
}

// Which entry of demo-config.js "transactions" belongs to this outcome.
// Returns null when there is no pre-executed transaction for it.
function signatureKeyFor(tx, status, allowlistFound, cRegisteredDuringSession) {
  if (status === STATUS.FAILED) {
    return !allowlistFound && tx.mode === MODE.ALLOWLIST ? "allowlistFailed" : null;
  }
  if (tx.mode === MODE.PLAIN) return "normalSuccess";
  if (tx.mode === MODE.MPC) return "mpcSuccess";
  if (tx.dst === "C" && cRegisteredDuringSession) {
    return "allowlistSuccessAfterRegister";
  }
  return "allowlistSuccess";
}

// Decides how a transaction ends. It only looks at what it is given:
//   balances                  balances of the token that is being moved
//   registered                accounts that are on the allowlist right now
//   cRegisteredDuringSession  whether C was added to the allowlist in this session
export function prepareResult(tx, { balances, registered, cRegisteredDuringSession }) {
  const amount = Number(tx.amount);
  const allowlistFound =
    !hasAllowlist(tx.mode) || (registered.has(tx.src) && registered.has(tx.dst));
  const insufficient = balances[tx.src] < amount;
  const status = allowlistFound && !insufficient ? STATUS.SUCCESS : STATUS.FAILED;

  const nextBalances = { ...balances };
  if (status === STATUS.SUCCESS) {
    nextBalances[tx.src] -= amount;
    nextBalances[tx.dst] += amount;
  }

  return {
    ...tx,
    status,
    allowlistFound,
    insufficient: status === STATUS.FAILED && allowlistFound && insufficient,
    signatureKey: signatureKeyFor(tx, status, allowlistFound, cRegisteredDuringSession),
    nextBalances,
  };
}
