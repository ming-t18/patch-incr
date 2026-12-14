import { describe, expect, test } from "bun:test";
import fc from "fast-check";
import * as s from "@/index";
import type { ArbApply } from "@/props";
import * as p from "@/props";
import { genChangeFromApply, genValueFromApply } from "@/props/gen";
import { propCanApplyApplies } from "./testPropsApply.test";

const atomicNoGen = s.atomic<string>();
const atomicWithGen = p.string();

// atomic
const _f: p.ImplsGetArbApply<typeof atomicNoGen> = false;
const _t: p.ImplsGetArbApply<typeof atomicWithGen> = true;

const rec11 = s.record({ a: atomicWithGen, b: atomicWithGen });
const rec10 = s.record({ a: atomicWithGen, b: atomicNoGen });
const rec00 = s.record({ a: atomicNoGen, b: atomicNoGen });
type _A = (typeof rec10)["getArbApply"];
type _B = p.AllHasArbApply<(typeof rec10)["shape"], "a" | "b">;

// rec
const _tr11: p.ImplsGetArbApply<typeof rec11> = true;
const _fr10: p.ImplsGetArbApply<typeof rec10> = false;
const _fr00: p.ImplsGetArbApply<typeof rec00> = false;

const pair11 = s.pair(atomicWithGen, atomicWithGen);
const pair10 = s.pair(atomicWithGen, atomicNoGen);
const pair00 = s.pair(atomicNoGen, atomicNoGen);

// pair
const _t11: p.ImplsGetArbApply<typeof pair11> = true;
const _f10: p.ImplsGetArbApply<typeof pair10> = false;
const _f00: p.ImplsGetArbApply<typeof pair00> = false;

const recordEmpty = s.record({});

const item = s.record({
	done: p.boolean(),
	text: p.string(),
	nested: s.record({
		a: p.string(),
		b: p.integer(),
	}),
});

const union = s.union(
	{
		boolean: p.boolean(),
		string: p.string(),
	},
	(x) => typeof x as "string" | "boolean",
);

const either = s.Either.either(item, s.record({ b: p.string() }));

const optional = s.optional(item);

describe("empty record", () => {
	test("correct type of getArbApply", () => {
		const _ = recordEmpty.getArbApply satisfies () => ArbApply<
			typeof recordEmpty
		>;
	});

	test("generate record", () => {
		fc.assert(
			fc.property(genValueFromApply(recordEmpty), (item) => {
				expect(typeof item).toBe("object");
				expect(Object.keys(item)).toHaveLength(0);
			}),
		);
	});

	test("generate record change", () => {
		fc.assert(
			fc.property(
				genValueFromApply(recordEmpty),
				genChangeFromApply(recordEmpty),
				(v, d) => {
					return propCanApplyApplies(recordEmpty, v, d);
				},
			),
		);
	});
});

describe("record with no arb", () => {
	const itemNoArb = s.record({
		done: s.atomic<boolean>(),
		text: p.string(),
	});
	const itemNoArb1 = s.record({
		done: s.atomic<boolean>(),
	});
	const itemHasArbRec = s.record({
		done: s.recBrand(s.atomic<boolean>()),
	});

	test("correct type of getArbApply", () => {
		const _ = itemNoArb.getArbApply satisfies undefined;
		const _1 = itemNoArb1.getArbApply satisfies undefined;
		const _2 = itemHasArbRec.getArbApply satisfies () => ArbApply<
			typeof itemHasArbRec
		>;
	});
});

describe("record with 2 fields", () => {
	test("correct type of getArbApply", () => {
		const _ = item.getArbApply satisfies () => ArbApply<typeof item>;
	});

	test("should generate record", () => {
		fc.assert(
			fc.property(genValueFromApply(item), (item) => {
				expect(typeof item).toBe("object");
				expect(typeof item.done).toBe("boolean");
				expect(typeof item.text).toBe("string");
			}),
		);
	});

	test("should generate record change", () => {
		fc.assert(
			fc.property(genValueFromApply(item), genChangeFromApply(item), (v, d) => {
				return propCanApplyApplies(item, v, d);
			}),
		);
	});
});

describe("union", () => {
	test("correct type of getArbApply", () => {
		const _ = union.getArbApply satisfies () => ArbApply<typeof union>;
	});

	test("should generate union", () => {
		fc.assert(
			fc.property(genValueFromApply(union), (u) => {
				return typeof u === "boolean" || typeof u === "string";
			}),
		);
	});

	test("should generate union change", () => {
		fc.assert(
			fc.property(
				genValueFromApply(union),
				genChangeFromApply(union),
				(v, d) => {
					return propCanApplyApplies(union, v, d);
				},
			),
		);
	});
});

describe("either", () => {
	test("should generate either change", () => {
		fc.assert(
			fc.property(
				genValueFromApply(either),
				genChangeFromApply(either),
				(v, d) => {
					return propCanApplyApplies(either, v, d);
				},
			),
		);
	});
});

describe("optional", () => {
	test("should generate optional change", () => {
		fc.assert(
			fc.property(
				genValueFromApply(optional),
				genChangeFromApply(optional),
				(v, d) => {
					return propCanApplyApplies(optional, v, d);
				},
			),
		);
	});
});
