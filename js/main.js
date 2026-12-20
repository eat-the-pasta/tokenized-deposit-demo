/*
 * Static visual demo. It deliberately has no backend, Dynamic SDK,
 * Solana RPC, secret, or environment-variable dependency. Values that
 * need to be replaced for a showing live in demo-config.js.
 */

import { MODE } from "./constants.js";
import { els } from "./elements.js";
import { mpcSign } from "./flow/mpc-flow.js";
import {
  handleAmountChange,
  handleSelect,
  handleSigClick,
  switchMode,
  toggleRegistration,
} from "./flow/ticket-actions.js";
import { sendTransaction } from "./flow/transfer-flow.js";
import { locked, state } from "./state.js";
import { bindHandlers } from "./view/handlers.js";
import { renderAll } from "./view/render.js";
import { renderTicket } from "./view/ticket-view.js";

bindHandlers({
  select: handleSelect,
  sigClick: handleSigClick,
  mpcSign,
  toggleRegistration,
});

document.querySelectorAll("[data-mode-button]").forEach((button) => {
  button.addEventListener("click", () => switchMode(button.dataset.modeButton));
});

els.srcSelect.addEventListener("click", (event) => {
  event.stopPropagation();
  if (locked() || state.mode === MODE.MPC) return;
  state.openSelect = state.openSelect === "src" ? null : "src";
  renderTicket();
});

els.dstSelect.addEventListener("click", (event) => {
  event.stopPropagation();
  if (locked()) return;
  state.openSelect = state.openSelect === "dst" ? null : "dst";
  renderTicket();
});

els.amount.addEventListener("input", (event) => {
  handleAmountChange(event.target.value.replace(/[^0-9]/g, "").slice(0, 12));
});

els.send.addEventListener("click", sendTransaction);

document.addEventListener("click", (event) => {
  if (!event.target.closest(".select-wrap") && state.openSelect) {
    state.openSelect = null;
    renderTicket();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.openSelect) {
    state.openSelect = null;
    renderTicket();
  }
});

renderAll();
