import { settings } from "../config.js";
import { MODE, MPC_SENDER } from "../constants.js";
import { nextFrame, wait } from "../lib/timing.js";
import { actor, amountValid, locked, state } from "../state.js";
import { renderActors } from "../view/actors-view.js";
import { discardSignature, renderAll, resetSignature, setStateNote } from "../view/render.js";
import { wires } from "../view/wire-layer.js";
import { runNetworkStage } from "./transfer-flow.js";

const BANK_ANSWER = {
  approved: { status: "OK", verdict: "ok", labelClass: "verdict ok-label" },
  rejected: { status: "NG", verdict: "ng", labelClass: "verdict ng-label" },
};

// Updates the given actors, then redraws them once.
function setActors({ dynamic, bank }) {
  if (dynamic) state.dynamicActor = dynamic;
  if (bank) state.bankActor = bank;
  renderActors();
}

export async function mpcSign() {
  if (locked()) return;
  if (state.mpcState === "approved" || state.mpcState === "rejected") {
    discardSignature();
    return;
  }
  if (!amountValid()) return;

  const tx = {
    no: state.txNo,
    src: MPC_SENDER,
    dst: state.dst,
    amount: state.amountDigits,
    mode: MODE.MPC,
  };
  const approved = Number(tx.amount) < settings.bankReviewThreshold;

  try {
    startSigning();
    await nextFrame();

    await requestBankReview();
    await receiveBankAnswer(approved);

    if (approved) await completeSignature(tx);
    else rejectSignature();
  } catch (error) {
    abortSigning();
    throw error;
  }
}

function startSigning() {
  state.checking = true;
  setStateNote("");
  state.mpcState = "checking";
  state.focusClass = "mpc-focus";
  state.netStatus = "";
  state.dynamicActor = actor("dim", "待機中");
  state.bankActor = actor("dim", "待機中");
  renderAll();
}

// The user's half fills first; then Dynamic asks the bank to review.
async function requestBankReview() {
  await wait(1050);

  const request = wires.ticketDynamicWire(false);
  if (request) {
    wires.drawLabel(request.labelAt, "署名依頼", "", "middle", request.side);
  }
  await wait(1050);
  setActors({ dynamic: actor("active", "署名依頼を受信") });
  await wait(1000);

  setActors({ dynamic: actor("active", "銀行へ確認を依頼") });
  const ask = wires.dynamicBankWire(false);
  if (ask) {
    wires.drawLabel(
      { x: ask.labelAt.x - 12, y: ask.labelAt.y + 5 },
      "内容確認",
      "",
      "end",
    );
  }
  await wait(900);

  setActors({
    dynamic: actor("dim", "銀行の回答を待機中"),
    bank: actor("active", "内容を確認中"),
  });
  await wait(1150);
}

// The bank answers OK or NG; Dynamic then joins the signature or refuses.
async function receiveBankAnswer(approved) {
  const answer = BANK_ANSWER[approved ? "approved" : "rejected"];

  setActors({ bank: actor("active", answer.status, answer.verdict) });
  const wire = wires.dynamicBankWire(true, approved);
  if (wire) {
    wires.drawLabel(
      { x: wire.labelAt.x + 14, y: wire.labelAt.y + 6 },
      answer.status,
      answer.labelClass,
      "start",
    );
  }
  await wait(1100);

  setActors({
    bank: actor("dim", answer.status, answer.verdict),
    dynamic: actor("active", "回答を受信"),
  });
  await wait(850);

  setActors({ dynamic: actor("active", approved ? "署名に参加" : "署名しない") });
  await wait(1000);
}

// Something went wrong half-way: put the ticket back so the demo can go on.
function abortSigning() {
  state.checking = false;
  state.busy = false;
  resetSignature();
  renderAll();
}

function rejectSignature() {
  state.mpcState = "rejected";
  state.signed = false;
  state.focusClass = "";
  state.checking = false;
  setStateNote("署名が完成しないため、チェーン上にも記録は残りません。");
  renderAll();
}

// Dynamic's half comes back, the signature is complete, and the transaction
// goes to the network.
async function completeSignature(tx) {
  const back = wires.ticketDynamicWire(true);
  if (back) {
    wires.drawLabel(back.labelAt, "署名", "ok-label", "middle", back.side);
  }
  await wait(950);

  state.mpcState = "approved";
  state.signed = true;
  renderAll();
  await wait(1150);

  state.focusClass = "";
  state.dynamicActor = actor("dim", "署名に参加");
  state.checking = false;
  state.busy = true;
  renderAll();
  void runNetworkStage(tx, { quick: true });
}
