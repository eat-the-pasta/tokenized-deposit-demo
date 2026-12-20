import { configuredSignature } from "../config.js";
import { ACCOUNTS, HISTORY_LIMIT, MODE, STATUS } from "../constants.js";
import { els } from "../elements.js";
import { classNames } from "../lib/class-names.js";
import { formatAmount } from "../lib/format.js";
import { animationDone, nextFrame, reducedMotion, wait } from "../lib/timing.js";
import { amountValid, idleActor, locked, state, tokenKind } from "../state.js";
import { hasAllowlist, prepareResult } from "../transfer-rules.js";
import { renderNetwork } from "../view/network-view.js";
import { clearTransient, renderAll, renderMode, resetSignature, setStateNote } from "../view/render.js";
import { renderTicket } from "../view/ticket-view.js";
import { wires } from "../view/wire-layer.js";

let cloneEl = null;

let flight = null;

async function flyIntoNetwork() {
  const ticket = els.stage.querySelector('[data-ticket="composer"]');
  const landing = els.stage.querySelector("[data-landing]");
  if (!ticket || !landing) return;

  const stageRect = els.stage.getBoundingClientRect();
  const cardRect = ticket.getBoundingClientRect();
  const clone = ticket.cloneNode(true);
  clone.removeAttribute("data-ticket");
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  clone.setAttribute("data-clone", "");
  clone.setAttribute("aria-hidden", "true");
  clone.querySelectorAll("button, input").forEach((node) => {
    node.disabled = true;
  });
  const cloneAmount = clone.querySelector(".amount input");
  if (cloneAmount) cloneAmount.value = els.amount.value;
  clone.classList.add("tx-fly");
  clone.classList.remove("ghost", "arrive");
  clone.style.left = `${cardRect.left - stageRect.left}px`;
  clone.style.top = `${cardRect.top - stageRect.top}px`;
  clone.style.width = `${cardRect.width}px`;
  els.stage.appendChild(clone);
  cloneEl = clone;

  const landRect = landing.getBoundingClientRect();
  const scale = Math.min(
    0.96,
    (landRect.height - 28) / cardRect.height,
    (landRect.width - 48) / cardRect.width,
  );
  const dx =
    landRect.left + landRect.width / 2 - (cardRect.left + cardRect.width / 2);
  const dy =
    landRect.top + landRect.height / 2 - (cardRect.top + cardRect.height / 2);
  flight = { dx, dy, scale };

  state.ghost = true;
  renderTicket();

  const animation = clone.animate(
    [
      { transform: "translate(0,0) rotate(0deg) scale(1)" },
      {
        transform:
          `translate(${dx * 0.52}px, ${dy * 0.52 - 54}px) ` +
          `rotate(-2.5deg) scale(${(1 + scale) / 2})`,
        offset: 0.54,
      },
      {
        transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${scale})`,
      },
    ],
    {
      duration: reducedMotion ? 80 : 1280,
      easing: "cubic-bezier(.42,.04,.24,1)",
      fill: "forwards",
    },
  );
  await animationDone(animation);
}

function setCloneRow(field, className) {
  const row = cloneEl?.querySelector(`[data-field="${field}"]`);
  if (row) row.className = className ? `row ${className}` : "row";
}

async function readInstruction() {
  state.netStatus = "命令を確認中";
  renderNetwork();
  for (const field of ["instruction", "source", "destination", "amount"]) {
    setCloneRow(field, "reading");
    await wait(field === "instruction" ? 560 : 650);
    setCloneRow(field, "read");
  }
}

async function checkAllowlistStage(tx, quick) {
  const registeredSnapshot = ACCOUNTS.filter((account) =>
    state.registered.has(account),
  );
  state.focusClass = "focus-allow";
  state.allowVisual = { phase: "checking", scan: null, hit: null };
  state.netStatus = "allowlistを確認中";
  renderAll();

  const wire = cloneEl ? wires.checkWire(cloneEl) : null;
  await wait(quick ? 560 : 720);

  let hitCandidate = false;
  for (const account of registeredSnapshot) {
    state.allowVisual = { phase: "checking", scan: account, hit: null };
    renderNetwork();
    await wait(quick ? 330 : 430);
    if (account === tx.dst) {
      hitCandidate = true;
      break;
    }
  }

  const found = tx.allowlistFound;
  state.allowVisual = {
    phase: found ? "found" : "not-found",
    scan: null,
    hit: found && hitCandidate ? tx.dst : null,
  };
  setCloneRow("destination", found ? "ok-row" : "ng-row");
  if (wire) wires.recolor(wire, found);
  renderAll();
  await wait(quick ? 760 : 980);

  state.focusClass = "";
  renderMode();
  return wire;
}

function countBalances(tx, nextBalances) {
  return new Promise((resolve) => {
    const base = { ...state.balances[tokenKind(tx.mode)] };
    const fromSrc = base[tx.src];
    const fromDst = base[tx.dst];
    const toSrc = nextBalances[tx.src];
    const toDst = nextBalances[tx.dst];

    if (reducedMotion) {
      state.balanceOverride = { ...nextBalances };
      renderNetwork();
      resolve();
      return;
    }

    const started = performance.now();
    const duration = 1120;
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      state.balanceOverride = {
        ...base,
        [tx.src]: Math.round(fromSrc + (toSrc - fromSrc) * eased),
        [tx.dst]: Math.round(fromDst + (toDst - fromDst) * eased),
      };
      renderNetwork();
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

async function executeStage(tx, nextBalances, checkWire) {
  state.focusClass = "focus-exec";
  state.netStatus = "programがtransferを実行中";
  setCloneRow("source", "ok-row");
  setCloneRow("amount", "ok-row");
  wires.fade(checkWire);
  renderAll();

  const plan = cloneEl ? wires.execPlan(cloneEl, tx.src, tx.dst) : null;
  const amountText = formatAmount(tx.amount);

  state.accountVisuals[tx.src].delta = `−${amountText}`;
  state.accountVisuals[tx.dst].delta = `+${amountText}`;
  renderNetwork();

  if (plan) wires.drawExecWire(plan.src);
  await wait(700);
  state.accountVisuals[tx.src].executing = true;
  state.accountVisuals[tx.src].deltaShow = true;
  renderNetwork();

  if (plan) wires.drawExecWire(plan.dst);
  await wait(700);
  state.accountVisuals[tx.dst].executing = true;
  state.accountVisuals[tx.dst].deltaShow = true;
  renderNetwork();
  await wait(780);

  await countBalances(tx, nextBalances);
  state.balances[tokenKind(tx.mode)] = { ...nextBalances };
  state.balanceOverride = null;
  state.accountVisuals[tx.src].executing = false;
  state.accountVisuals[tx.src].changed = true;
  state.accountVisuals[tx.dst].executing = false;
  state.accountVisuals[tx.dst].changed = true;
  state.focusClass = "";
  renderAll();
  await wait(320);
}

async function moveToHistory(item) {
  state.netStatus = "履歴へ記録中";
  renderNetwork();
  wires.fadeAll();
  await nextFrame();

  const target = els.stage.querySelector(`[data-history-no="${item.no}"]`);
  if (!cloneEl || !target || !flight) {
    if (cloneEl) cloneEl.remove();
    cloneEl = null;
    flight = null;
    state.pendingHistoryNo = null;
    wires.clear();
    renderNetwork();
    return;
  }

  const cardRect = cloneEl.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const dx =
    flight.dx +
    (targetRect.left + targetRect.width / 2 -
      (cardRect.left + cardRect.width / 2));
  const dy =
    flight.dy +
    (targetRect.top + targetRect.height / 2 -
      (cardRect.top + cardRect.height / 2));
  const duration = reducedMotion ? 80 : 1120;
  const animation = cloneEl.animate(
    [
      {
        transform: `translate(${flight.dx}px, ${flight.dy}px) scale(${flight.scale})`,
        opacity: 1,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(.3)`,
        opacity: 0,
      },
    ],
    {
      duration,
      easing: "cubic-bezier(.45,.02,.25,1)",
      fill: "forwards",
    },
  );

  window.setTimeout(
    () => {
      state.pendingHistoryNo = null;
      renderNetwork();
    },
    reducedMotion ? 20 : duration * 0.52,
  );

  await animationDone(animation);
  cloneEl.remove();
  cloneEl = null;
  flight = null;
  wires.clear();
}

export async function runNetworkStage(tx, { quick = false } = {}) {
  const result = prepareResult(tx, {
    balances: state.balances[tokenKind(tx.mode)],
    registered: state.registered,
    cRegisteredDuringSession: state.cRegisteredDuringSession,
  });
  try {
    await receiveAtNetwork();
    await readInstruction();

    const checkWire = await checkDestination(tx, result, quick);
    if (result.status === STATUS.SUCCESS) {
      await executeStage(result, result.nextBalances, checkWire);
    } else {
      await showFailure(tx, result);
    }

    const statusText = verdictText(result);
    await showVerdict(result, statusText);
    await recordHistory(tx, result, statusText);
    prepareNextTransaction(tx);
  } catch (error) {
    abortTransfer();
    throw error;
  } finally {
    state.busy = false;
    renderAll();
  }
}

// Something went wrong half-way: drop the flying ticket and bring the composer
// back, unsigned, so the demo can go on.
function abortTransfer() {
  cloneEl?.remove();
  cloneEl = null;
  flight = null;
  state.ghost = false;
  state.pendingHistoryNo = null;
  resetSignature();
  clearTransient();
}

async function receiveAtNetwork() {
  state.openSelect = null;
  clearTransient();
  await nextFrame();
  await flyIntoNetwork();

  state.receiving = true;
  state.netStatus = "トランザクションを受信";
  renderAll();
  await wait(820);
  state.receiving = false;
  renderNetwork();
}

// Plain transfers have no allowlist, so only the destination row is marked.
async function checkDestination(tx, result, quick) {
  if (hasAllowlist(tx.mode)) return checkAllowlistStage(result, quick);

  setCloneRow(
    "destination",
    result.status === STATUS.SUCCESS ? "ok-row" : "ng-row",
  );
  return null;
}

async function showFailure(tx, result) {
  if (result.insufficient) setCloneRow("amount", "ng-row");
  state.accountVisuals[tx.src].unchanged = true;
  state.accountVisuals[tx.dst].unchanged = true;
  renderNetwork();
  await wait(result.insufficient ? 820 : 420);
}

function verdictText(result) {
  if (result.status === STATUS.SUCCESS) return "成功";
  return result.insufficient ? "残高不足で失敗" : "失敗";
}

async function showVerdict(result, statusText) {
  const stamp = cloneEl?.querySelector("[data-stamp]");
  if (stamp) {
    stamp.textContent = result.status;
    stamp.className = classNames(
      "stamp",
      "show",
      result.status === STATUS.SUCCESS && "ok-stamp",
    );
  }

  state.netStatus = statusText;
  renderNetwork();
  await wait(1850);
}

async function recordHistory(tx, result, statusText) {
  const item = {
    no: tx.no,
    src: tx.src,
    dst: tx.dst,
    amount: tx.amount,
    status: result.status,
    signature: result.signatureKey ? configuredSignature(result.signatureKey) : null,
  };
  state.history = [...state.history, item].slice(-HISTORY_LIMIT);
  state.pendingHistoryNo = item.no;
  renderNetwork();
  await moveToHistory(item);

  state.netStatus = `${statusText} — 履歴に記録済み`;
  renderNetwork();
  await wait(1150);
}

// Brings the composer back with a fresh, unsigned ticket.
function prepareNextTransaction(tx) {
  state.ghost = false;
  state.signed = false;
  state.mpcState = "idle";
  state.dynamicActor = idleActor();
  state.bankActor = idleActor();
  state.txNo = tx.no + 1;
  clearTransient(true);
  state.arrive = true;
  renderTicket();
  window.setTimeout(() => {
    state.arrive = false;
    renderTicket();
  }, 600);
}

export function sendTransaction() {
  if (locked() || !state.signed || !amountValid() || state.mode === MODE.MPC) {
    return;
  }
  const tx = {
    no: state.txNo,
    src: state.src,
    dst: state.dst,
    amount: state.amountDigits,
    mode: state.mode,
  };
  state.busy = true;
  setStateNote("");
  renderAll();
  void runNetworkStage(tx, { quick: false });
}
