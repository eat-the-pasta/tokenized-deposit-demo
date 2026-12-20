import { ACCOUNTS, MODE, MPC_DESTINATIONS } from "../constants.js";
import { els } from "../elements.js";
import { classNames } from "../lib/class-names.js";
import { formatAmount, formatTxNo } from "../lib/format.js";
import { amountValid, locked, state } from "../state.js";
import { handlers } from "./handlers.js";

function renderSelect(kind) {
  const isSrc = kind === "src";
  const value = isSrc ? state.src : state.dst;
  const wrap = isSrc ? els.srcWrap : els.dstWrap;
  const button = isSrc ? els.srcSelect : els.dstSelect;
  const menu = isSrc ? els.srcMenu : els.dstMenu;
  const fixed = isSrc && state.mode === MODE.MPC;
  const options = !isSrc && state.mode === MODE.MPC ? MPC_DESTINATIONS : ACCOUNTS;
  const open = state.openSelect === kind && !fixed;

  wrap.classList.toggle("open", open);
  button.disabled = locked() || fixed;
  button.setAttribute("aria-label", `${isSrc ? "source" : "destination"} ${value}`);
  button.setAttribute("aria-expanded", String(open));
  button.querySelector(".select-value").textContent = value;
  const caret = button.querySelector(".caret");
  if (caret) caret.style.visibility = fixed ? "hidden" : "";

  menu.innerHTML = "";
  options.forEach((account) => {
    const option = document.createElement("button");
    option.type = "button";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(value === account));
    option.setAttribute(
      "aria-label",
      `${isSrc ? "source" : "destination"} ${account}`,
    );
    option.disabled = locked();
    option.textContent = account;
    option.addEventListener("click", (event) => {
      event.stopPropagation();
      handlers.select(kind, account);
    });
    menu.appendChild(option);
  });
}

const MPC_SIGNATURE_LABEL = {
  idle: "署名する",
  checking: "署名手続き中",
  approved: "署名完成",
  rejected: "署名を取り消す",
};

const MPC_SIGNATURE_ACTION = {
  idle: { text: "署名する →", className: "mpc-sig-action" },
  checking: { text: "署名手続き中…", className: "mpc-sig-action dim" },
  approved: { text: "署名完成", className: "mpc-sig-action ok" },
  rejected: { text: "銀行確認により拒否", className: "mpc-sig-action ng" },
};

const DYNAMIC_HALF_CLASS = { approved: " filled", rejected: " rejected" };

// [maximum text length, font size]; longer text falls back to the last size.
const AMOUNT_FONT_SIZES = [
  [7, "17px"],
  [9, "15.5px"],
  [11, "13.5px"],
  [13, "11px"],
];
const AMOUNT_FONT_SIZE_MIN = "9.5px";

function amountFontSize(length) {
  const match = AMOUNT_FONT_SIZES.find(([maxLength]) => length <= maxLength);
  return match ? match[1] : AMOUNT_FONT_SIZE_MIN;
}

function renderSignature() {
  const area = els.signatureArea;
  area.innerHTML = "";

  if (state.mode === MODE.MPC) renderMpcSignature(area);
  else renderPlainSignature(area);
}

function renderPlainSignature(area) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "sig-button";
  button.disabled = locked();
  button.setAttribute("aria-pressed", String(state.signed));
  button.setAttribute("aria-label", state.signed ? "署名を取り消す" : "署名する");
  button.innerHTML = `
      <span class="sig-line"><span class="sig-name"></span></span>
      <span class="sig-state">${state.signed ? "署名済み" : "クリックして署名"}</span>
    `;
  button.querySelector(".sig-name").textContent = state.src;
  button.addEventListener("click", handlers.sigClick);
  area.appendChild(button);
}

function renderMpcSignature(area) {
  const userFilled = state.mpcState !== "idle";
  const dynamicFilled = state.mpcState === "approved";
  const action = MPC_SIGNATURE_ACTION[state.mpcState];

  const button = document.createElement("button");
  button.type = "button";
  button.className = "mpc-sig-button";
  button.disabled = locked();
  button.setAttribute("aria-label", MPC_SIGNATURE_LABEL[state.mpcState]);
  button.innerHTML = `
    <span class="sig-halves">
      <span class="sig-half half-user${userFilled ? " filled" : ""}">
        <span class="half-who">利用者の分</span>
        <span class="half-name"></span>
        <span class="half-state">${userFilled ? "署名済み" : "未署名"}</span>
      </span>
      <span class="sig-half half-dynamic${DYNAMIC_HALF_CLASS[state.mpcState] ?? ""}">
        <span class="half-who">Dynamicの分</span>
        <span class="half-name">Dynamic</span>
        <span class="half-state">${dynamicFilled ? "署名済み" : "未署名"}</span>
      </span>
    </span>
    <span class="${action.className}">${action.text}</span>
  `;
  button.querySelector(".half-user .half-name").textContent = state.src;
  button.addEventListener("click", () => void handlers.mpcSign());
  area.appendChild(button);
}

export function renderTicket() {
  els.ticket.className = classNames(
    "tx",
    state.signed && "signed",
    state.ghost && "ghost",
    state.arrive && "arrive",
  );
  els.txNo.textContent = `TX #${formatTxNo(state.txNo)}`;

  renderSelect("src");
  renderSelect("dst");

  const amountText = formatAmount(state.amountDigits);
  if (document.activeElement !== els.amount || els.amount.value !== amountText) {
    els.amount.value = amountText;
  }
  els.amount.disabled = locked();
  els.amount.style.fontSize = amountFontSize(amountText.length);

  els.warn.classList.toggle("show", !amountValid());
  renderSignature();

  els.send.style.display = state.mode === MODE.MPC ? "none" : "";
  els.send.disabled = locked() || !state.signed || !amountValid();
}
