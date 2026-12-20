import { explorerUrl } from "../config.js";
import { ACCOUNTS, STATUS } from "../constants.js";
import { els } from "../elements.js";
import { classNames } from "../lib/class-names.js";
import { formatAmount, formatTxNo } from "../lib/format.js";
import { currentBalances, locked, state } from "../state.js";
import { hasAllowlist } from "../transfer-rules.js";
import { handlers } from "./handlers.js";

const ALLOW_BOX_CLASS = {
  checking: "allow checking",
  found: "allow found",
  "not-found": "allow not-found",
};

const VERDICT_CLASS = { [STATUS.SUCCESS]: "ok", [STATUS.FAILED]: "ng" };

function createSpan(className, text) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

export function renderNetwork() {
  const showAllowlist = hasAllowlist(state.mode);
  els.network.classList.toggle("receiving", state.receiving);
  els.netStatus.textContent = state.netStatus;

  renderAllowlist(showAllowlist);
  renderAccounts(showAllowlist);
  renderHistory();
}

function renderAllowlist(show) {
  els.allowBox.hidden = !show;
  els.allowBox.className = ALLOW_BOX_CLASS[state.allowVisual.phase] ?? "allow";

  els.allowList.innerHTML = "";
  ACCOUNTS.filter((account) => state.registered.has(account)).forEach(
    (account) => els.allowList.appendChild(createAllowItem(account)),
  );
}

function createAllowItem(account) {
  const item = document.createElement("li");
  item.dataset.acct = account;
  item.className = classNames(
    state.allowVisual.scan === account && "scan",
    state.allowVisual.hit === account && "hit",
    state.addedAccount === account && "added",
  );

  const button = document.createElement("button");
  button.type = "button";
  button.className = "allow-chip";
  button.disabled = locked();
  button.setAttribute("aria-label", `${account}をallowlistから外す`);
  button.textContent = account;
  button.addEventListener("click", () =>
    void handlers.toggleRegistration(account, false),
  );
  item.appendChild(button);
  return item;
}

function renderAccounts(showAllowlist) {
  const balances = currentBalances();
  els.accounts.innerHTML = "";
  ACCOUNTS.forEach((account) => {
    els.accounts.appendChild(
      createAccountBox(account, balances[account], showAllowlist),
    );
  });
}

function createAccountBox(account, balance, showAllowlist) {
  const registered = state.registered.has(account);
  const visual = state.accountVisuals[account];
  const box = document.createElement(showAllowlist ? "button" : "div");
  if (showAllowlist) box.type = "button";
  box.dataset.acctBox = account;
  box.className = classNames(
    "acct-box",
    !showAllowlist && "static",
    showAllowlist && !registered && "unregistered",
    visual.executing && "executing",
    visual.changed && "changed",
    visual.unchanged && "unchanged",
  );

  if (showAllowlist) {
    box.disabled = locked();
    box.setAttribute("aria-pressed", String(registered));
    box.setAttribute(
      "aria-label",
      registered
        ? `${account}のallowlist登録を解除する`
        : `${account}をallowlistに登録する`,
    );
    box.addEventListener("click", () =>
      void handlers.toggleRegistration(account, !registered),
    );
  }

  box.appendChild(createSpan("name", account));

  const delta = document.createElement("span");
  delta.className = `delta${visual.deltaShow ? " show" : ""}`;
  delta.setAttribute("aria-hidden", "true");
  delta.textContent = visual.delta || "";
  box.appendChild(delta);

  if (showAllowlist) {
    const addMark = document.createElement("span");
    addMark.className = "add-mark";
    addMark.setAttribute("aria-hidden", "true");
    addMark.textContent = "＋";
    box.appendChild(addMark);
  }

  box.appendChild(createSpan("bal", formatAmount(balance)));
  return box;
}

function renderHistory() {
  els.historyList.innerHTML = "";
  state.history.forEach((item) =>
    els.historyList.appendChild(createHistoryRow(item)),
  );
}

function createHistoryRow(item) {
  const row = document.createElement("li");
  row.dataset.historyNo = String(item.no);
  row.className =
    `history-item${state.pendingHistoryNo === item.no ? " pending" : ""}`;

  row.appendChild(createSpan("no", `#${formatTxNo(item.no)}`));
  row.appendChild(createSpan("route", `${item.src} → ${item.dst}`));

  const amount = document.createElement("span");
  amount.textContent = formatAmount(item.amount);
  row.appendChild(amount);

  row.appendChild(
    createSpan(
      `verdict ${VERDICT_CLASS[item.status] ?? ""}`,
      item.status,
    ),
  );

  if (item.signature) {
    const link = document.createElement("a");
    link.href = explorerUrl(item.signature);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Explorer ↗";
    row.appendChild(link);

    row.appendChild(createSpan("prepared", "事前に実行した取引"));
  }

  return row;
}
