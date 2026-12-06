import { describe, test } from "bun:test";
import * as s from "@/index";
import * as p from "@/props";

const rec = s.record({
	name: s.record({ first: p.string(), last: p.string() }),
	id: p.integer(),
});

const recWithUnit = s.record({
	name: s.record({ first: p.string(), last: s.nullType() }),
	id: p.integer(),
});

const recWithIgnored = s.record({
	name: s.record({ first: p.string(), last: s.ignored() }),
	id: p.integer(),
});

const union1 = s.union(
	{
		a: p.string(),
		b: p.integer(),
		c: p.boolean(),
	},
	(x) => (typeof x === "string" ? "a" : typeof x === "number" ? "b" : "c"),
);
const union2Elim = s.union(
	{
		a: p.string(),
		b: p.integer(),
	},
	(x) => (typeof x === "string" ? "a" : "b"),
);
const union2Unit = s.union(
	{
		a: p.string(),
		b: p.integer(),
		c: s.nullType(),
	},
	(x) => (typeof x === "string" ? "a" : typeof x === "number" ? "b" : "c"),
);
const union2Ignored = s.union(
	{
		a: p.string(),
		b: p.integer(),
		c: s.ignored(),
	},
	(x) => (typeof x === "string" ? "a" : typeof x === "number" ? "b" : "c"),
);

const _exampleUnion1: s.$T<typeof union1> = 1;
const exampleUnion2: s.$T<typeof union2Elim> = "xyz";
const exampleUnion2u: s.$T<typeof union2Unit> = "xyz";
const _exampleUnion2i: s.$T<typeof union2Ignored> = "xyz";

const example: s.$T<typeof rec> = {
	name: { first: "First", last: "Last" },
	id: 1,
};
const dExample: s.$D<typeof rec> = {
	name: { last: s.makeReplaceOnly("Last1") },
	id: s.makeReplaceOnly(2),
};

const exampleUnit: s.$T<typeof recWithUnit> = {
	name: { first: "First", last: null },
	id: 1,
};

describe("AIgnored example", () => {
	test.skip("type checking", () => {
		const _shouldAssignIntoIgnoredValue: s.$T<typeof recWithIgnored> = example;
		const _shouldAssignIntoIgnoredValueWithUnit: s.$T<typeof recWithIgnored> =
			exampleUnit;
		const _shouldAssignIntoIgnoredChange: s.$D<typeof recWithIgnored> =
			dExample;
		const _shouldAssignUnion1: s.$T<typeof union1> = exampleUnion2;
		const _shouldAssignUnion2i: s.$T<typeof union2Ignored> = exampleUnion2u;
	});
});
