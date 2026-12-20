// Values that several modules agree on.

export const ACCOUNTS = ["A", "B", "C"];

// The three scenarios. The same strings are used in index.html and styles.css.
export const MODE = Object.freeze({
  PLAIN: "plain",
  ALLOWLIST: "allowlist",
  MPC: "mpc",
});

export const STATUS = Object.freeze({
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
});

// In the MPC scenario the sender is fixed, and the destination is someone else.
export const MPC_SENDER = "A";
export const MPC_DESTINATIONS = ACCOUNTS.filter((account) => account !== MPC_SENDER);

// How many finished transactions the history list keeps.
export const HISTORY_LIMIT = 5;
