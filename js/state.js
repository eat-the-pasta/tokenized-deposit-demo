import { settings } from "./config.js";
import { MODE } from "./constants.js";

// How Dynamic and the bank are shown while a signature is being made.
export function actor(stateName, status, verdict = null) {
  return { state: stateName, status, verdict };
}

export function idleActor() {
  return actor("idle", "待機中");
}

export function idleAllowVisual() {
  return { phase: "idle", scan: null, hit: null };
}

function idleAccountVisual() {
  return {
    executing: false,
    changed: false,
    unchanged: false,
    delta: null,
    deltaShow: false,
  };
}

export function idleVisuals() {
  return {
    A: idleAccountVisual(),
    B: idleAccountVisual(),
    C: idleAccountVisual(),
  };
}

export const state = {
  mode: MODE.PLAIN,
  src: "A",
  dst: "C",
  amountDigits: "100",
  signed: false,
  mpcState: "idle", // idle | checking | approved | rejected
  txNo: 1,
  busy: false,
  checking: false,
  registering: false,
  ghost: false,
  arrive: false,
  openSelect: null,
  netStatus: "",
  receiving: false,
  focusClass: "",
  balances: {
    plain: { ...settings.initialBalances.plain },
    gated: { ...settings.initialBalances.gated },
  },
  balanceOverride: null,
  registered: new Set(settings.initialRegistered),
  cRegisteredDuringSession: false,
  allowVisual: idleAllowVisual(),
  addedAccount: null,
  accountVisuals: idleVisuals(),
  dynamicActor: idleActor(),
  bankActor: idleActor(),
  history: [],
  pendingHistoryNo: null,
  stateNoteHtml: "",
  stateNoteError: false,
};

export function amountValid() {
  return state.amountDigits !== "" && state.amountDigits !== "0";
}

export function locked() {
  return state.busy || state.checking || state.registering;
}

export function tokenKind(mode = state.mode) {
  return mode === MODE.PLAIN ? "plain" : "gated";
}

export function currentBalances(mode = state.mode) {
  return state.balanceOverride || state.balances[tokenKind(mode)];
}
