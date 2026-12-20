import assert from "node:assert/strict";
import { test } from "node:test";
import { classNames } from "../js/lib/class-names.js";
import { formatAmount, formatTxNo } from "../js/lib/format.js";

test("formatAmount groups digits and ignores everything else", () => {
  assert.equal(formatAmount("1234567"), "1,234,567");
  assert.equal(formatAmount("12ab34"), "1,234");
  assert.equal(formatAmount(""), "");
  assert.equal(formatAmount("abc"), "");
});

test("formatTxNo pads to three digits", () => {
  assert.equal(formatTxNo(1), "001");
  assert.equal(formatTxNo(42), "042");
  assert.equal(formatTxNo(1234), "1234");
});

test("classNames keeps only the truthy names", () => {
  assert.equal(classNames("a", false, "b", null, undefined, "", "c"), "a b c");
  assert.equal(classNames(false), "");
});
