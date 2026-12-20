import { configuredSignature, explorerUrl } from "../config.js";
import { MODE, MPC_DESTINATIONS, MPC_SENDER } from "../constants.js";
import { els } from "../elements.js";
import { wait } from "../lib/timing.js";
import { amountValid, locked, state } from "../state.js";
import { hasAllowlist } from "../transfer-rules.js";
import { renderNetwork } from "../view/network-view.js";
import { clearTransient, discardSignature, renderAll, resetSignature, setStateNote } from "../view/render.js";
import { renderTicket } from "../view/ticket-view.js";

export function handleSelect(kind, account) {
  state.openSelect = null;
  if (locked()) {
    renderTicket();
    return;
  }

  if (kind === "src") {
    if (account === state.src) {
      renderTicket();
      return;
    }
    if (account === state.dst) state.dst = state.src;
    state.src = account;
  } else {
    if (account === state.dst) {
      renderTicket();
      return;
    }
    if (account === state.src && state.mode !== MODE.MPC) state.src = state.dst;
    state.dst = account;
  }

  discardSignature();
}

export function handleAmountChange(digits) {
  const normalized = digits.replace(/^0+(?=\d)/, "");
  if (normalized === state.amountDigits) {
    renderTicket();
    return;
  }
  state.amountDigits = normalized;
  discardSignature();
  els.amount.focus();
  const end = els.amount.value.length;
  els.amount.setSelectionRange(end, end);
}

export function handleSigClick() {
  if (locked() || !amountValid()) return;
  state.signed = !state.signed;
  setStateNote("");
  renderAll();
}

export function switchMode(next) {
  if (next === state.mode || locked()) return;
  state.mode = next;
  state.openSelect = null;
  state.ghost = false;
  resetSignature();
  setStateNote("");
  if (next === MODE.MPC) {
    state.src = MPC_SENDER;
    if (state.dst === MPC_SENDER) state.dst = MPC_DESTINATIONS[0];
  }
  clearTransient();
}

export async function toggleRegistration(account, target) {
  if (locked() || !hasAllowlist(state.mode)) return;
  state.registering = true;
  try {
    await applyRegistration(account, target);
  } catch (error) {
    state.registering = false;
    state.netStatus = "";
    renderAll();
    throw error;
  }
}

async function applyRegistration(account, target) {
  state.netStatus = "allowlistを更新中";
  setStateNote("");
  renderAll();

  await wait(520);

  if (target) state.registered.add(account);
  else state.registered.delete(account);

  if (account === "C") {
    state.cRegisteredDuringSession = target;
  }

  state.registering = false;
  state.netStatus = "";
  if (target) {
    state.addedAccount = account;
    window.setTimeout(() => {
      state.addedAccount = null;
      renderNetwork();
    }, 800);
  }

  if (target && account === "C") {
    const signature = configuredSignature("allowlistRegisterC");
    if (signature) {
      setStateNote(
        `<a href="${explorerUrl(signature)}" target="_blank" rel="noopener noreferrer">Explorer ↗</a> 事前に実行した取引`,
      );
    }
  }

  renderAll();
}
