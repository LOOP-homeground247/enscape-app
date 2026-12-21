import { validateAmounts } from "../src/lib/receipt/amounts.ts";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function input(values, extra = {}) {
  const states = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== "" && value !== null && value !== undefined) {
      states[key] = extra.states?.[key] ?? "entered";
    }
  }
  return {
    currency: extra.currency ?? "KRW",
    tax: extra.tax ?? "mixed",
    compositionComplete: extra.compositionComplete ?? true,
    values: {
      total: values.total ?? "",
      supply: values.supply ?? "",
      exempt: values.exempt ?? "",
      vat: values.vat ?? "",
    },
    states: { ...states, ...(extra.states ?? {}) },
    fieldChecks: extra.fieldChecks ?? {},
  };
}

const tc01 = validateAmounts(input({ total: "18000", supply: "10000", exempt: "7000", vat: "1000" }));
assert(tc01.validationStatus === "MATCHED" && tc01.netAmount === "17000", "TC01");

const tc02 = validateAmounts(input({ total: "18100", supply: "10000", exempt: "7000", vat: "1000" }));
assert(tc02.validationStatus === "MISMATCH" && tc02.difference === "100", "TC02");

const tc03 = validateAmounts(input({ total: "18000", supply: "10000", exempt: "", vat: "1000" }));
assert(tc03.validationStatus === "DERIVED" && tc03.suggestions[0]?.value === "7000", "TC03");

const tc05 = validateAmounts(input({ total: "18000", supply: "10000", exempt: "7000", vat: "" }));
assert(tc05.expenseStatus === "PROVISIONAL" && tc05.netAmount === "17000", "TC05");

const tc07 = validateAmounts(input({ total: "18000", supply: "", exempt: "", vat: "1000" }));
assert(tc07.validationStatus === "INSUFFICIENT" && tc07.netAmount === "17000", "TC07");

const tc12 = validateAmounts(input({ total: "1000", supply: "", exempt: "", vat: "1100" }));
assert(tc12.validationStatus === "INVALID" && tc12.netAmount === null, "TC12");

const tc13 = validateAmounts(
  input(
    { total: "18000", supply: "10000", exempt: "7000", vat: "1000" },
    { compositionComplete: false },
  ),
);
assert(tc13.validationStatus === "INSUFFICIENT" && tc13.independentlyVerified === false, "TC13");

const tc14 = validateAmounts(
  input(
    { total: "18000", supply: "10000", exempt: "7000", vat: "1000" },
    { states: { exempt: "calculated" } },
  ),
);
assert(tc14.validationStatus === "DERIVED" && tc14.independentlyVerified === false, "TC14");

const empty = validateAmounts(input({ total: "18000", supply: "10000", exempt: "", vat: "1000" }));
const zero = validateAmounts(input({ total: "18000", supply: "17000", exempt: "0", vat: "1000" }));
assert(empty.validationStatus === "DERIVED" && zero.validationStatus === "MATCHED", "empty vs zero");

console.log("frontend amount checks passed");
