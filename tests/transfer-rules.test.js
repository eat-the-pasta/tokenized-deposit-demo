import assert from "node:assert/strict";
import { test } from "node:test";
import { MODE, STATUS } from "../js/constants.js";
import { hasAllowlist, prepareResult } from "../js/transfer-rules.js";

const balances = () => ({ A: 1000, B: 500, C: 0 });
const situation = (overrides = {}) => ({
  balances: balances(),
  registered: new Set(["A", "B"]),
  cRegisteredDuringSession: false,
  ...overrides,
});
const tx = (overrides = {}) => ({
  no: 1,
  src: "A",
  dst: "B",
  amount: "100",
  mode: MODE.ALLOWLIST,
  ...overrides,
});

test("only the plain scenario has no allowlist", () => {
  assert.equal(hasAllowlist(MODE.PLAIN), false);
  assert.equal(hasAllowlist(MODE.ALLOWLIST), true);
  assert.equal(hasAllowlist(MODE.MPC), true);
});

test("plain: succeeds without any allowlist and moves the balance", () => {
  const result = prepareResult(
    tx({ mode: MODE.PLAIN, dst: "C" }),
    situation({ registered: new Set() }),
  );
  assert.equal(result.status, STATUS.SUCCESS);
  assert.equal(result.signatureKey, "normalSuccess");
  assert.deepEqual(result.nextBalances, { A: 900, B: 500, C: 100 });
});

test("plain: fails on insufficient balance and leaves balances alone", () => {
  const result = prepareResult(tx({ mode: MODE.PLAIN, amount: "1001" }), situation());
  assert.equal(result.status, STATUS.FAILED);
  assert.equal(result.insufficient, true);
  assert.equal(result.signatureKey, null);
  assert.deepEqual(result.nextBalances, balances());
});

test("plain: sending exactly the whole balance is allowed", () => {
  const result = prepareResult(tx({ mode: MODE.PLAIN, amount: "1000" }), situation());
  assert.equal(result.status, STATUS.SUCCESS);
  assert.deepEqual(result.nextBalances, { A: 0, B: 1500, C: 0 });
});

test("allowlist: an unregistered destination fails with its own transaction", () => {
  const result = prepareResult(tx({ dst: "C" }), situation());
  assert.equal(result.status, STATUS.FAILED);
  assert.equal(result.allowlistFound, false);
  assert.equal(result.insufficient, false);
  assert.equal(result.signatureKey, "allowlistFailed");
});

test("allowlist: the allowlist is reported before the balance", () => {
  const result = prepareResult(tx({ dst: "C", amount: "5000" }), situation());
  assert.equal(result.allowlistFound, false);
  assert.equal(result.insufficient, false);
});

test("allowlist: success, and success after C was registered", () => {
  const registered = new Set(["A", "B", "C"]);
  assert.equal(
    prepareResult(tx(), situation()).signatureKey,
    "allowlistSuccess",
  );
  assert.equal(
    prepareResult(tx({ dst: "C" }), situation({ registered })).signatureKey,
    "allowlistSuccess",
  );
  assert.equal(
    prepareResult(
      tx({ dst: "C" }),
      situation({ registered, cRegisteredDuringSession: true }),
    ).signatureKey,
    "allowlistSuccessAfterRegister",
  );
});

test("mpc: success has its own transaction, failure has none", () => {
  const mpc = (overrides) => tx({ mode: MODE.MPC, ...overrides });
  assert.equal(prepareResult(mpc(), situation()).signatureKey, "mpcSuccess");
  assert.equal(
    prepareResult(mpc(), situation({ registered: new Set(["B"]) })).signatureKey,
    null,
  );
});

test("it does not change what it is given", () => {
  const given = situation();
  Object.freeze(given.balances);
  Object.freeze(given);
  assert.doesNotThrow(() => prepareResult(tx(), given));
  assert.deepEqual(given.balances, balances());
});
