import { els } from "../elements.js";
import { idleActor, idleAllowVisual, idleVisuals, locked, state } from "../state.js";
import { renderActors } from "./actors-view.js";
import { renderNetwork } from "./network-view.js";
import { renderTicket } from "./ticket-view.js";
import { wires } from "./wire-layer.js";

export function setStateNote(html = "", error = false) {
  state.stateNoteHtml = html;
  state.stateNoteError = error;
  renderStateNote();
}

function renderStateNote() {
  els.stateNote.innerHTML = state.stateNoteHtml;
  els.stateNote.classList.toggle("error", state.stateNoteError);
}

export function renderMode() {
  els.app.dataset.mode = state.mode;
  document.querySelectorAll("[data-mode-button]").forEach((button) => {
    const active = button.dataset.modeButton === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
    button.disabled = locked();
  });
  els.stage.className = `stage${state.focusClass ? ` ${state.focusClass}` : ""}`;
}

export function renderAll() {
  renderStateNote();
  renderMode();
  renderTicket();
  renderActors();
  renderNetwork();
}

export function clearTransient(keepStatus = false) {
  wires.clear();
  state.focusClass = "";
  state.receiving = false;
  state.allowVisual = idleAllowVisual();
  state.accountVisuals = idleVisuals();
  state.balanceOverride = null;
  if (!keepStatus) state.netStatus = "";
  renderAll();
}

export function resetSignature() {
  state.signed = false;
  state.mpcState = "idle";
  state.dynamicActor = idleActor();
  state.bankActor = idleActor();
  wires.clear();
  state.focusClass = "";
}

// The ticket changed, so a signature made on the old one no longer counts.
export function discardSignature() {
  resetSignature();
  setStateNote("");
  renderAll();
}
