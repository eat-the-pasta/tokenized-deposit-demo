

const $ = (selector) => document.querySelector(selector);

export const els = {
  app: $("#app"),
  stage: $("#stage"),
  stateNote: $("#state-note"),
  ticket: $("#ticket"),
  txNo: $("#tx-no"),
  srcWrap: $("#src-select-wrap"),
  dstWrap: $("#dst-select-wrap"),
  srcSelect: $("#src-select"),
  dstSelect: $("#dst-select"),
  srcMenu: $("#src-menu"),
  dstMenu: $("#dst-menu"),
  amount: $("#amount-input"),
  warn: $("#amount-warn"),
  signatureArea: $("#signature-area"),
  send: $("#send-button"),
  network: $("#network"),
  netStatus: $("#net-status"),
  allowBox: $("#allow-box"),
  allowList: $("#allow-list"),
  accounts: $("#accounts"),
  historyList: $("#history-list"),
  wires: $("#wires"),
};
