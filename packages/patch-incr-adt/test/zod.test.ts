import { describe, expect, test } from "bun:test";
import { atomicWithZod } from "@/derive/zod/impls/atomic";
import "@/derive/zod/impls/optional";
import "@/derive/zod/impls/constant";
import "@/derive/zod/impls/record";
import "@/derive/zod/impls/tuple";
import "@/derive/zod/impls/union";
import "@/derive/zod/impls/taggedUnion";
import "@/derive/zod/impls/singleKey";
import fc from "fast-check";
import { z } from "zod";
import * as s from "@/index";

describe("constant", () => {
	test("constant example", () => {
		const zConst = s.constant("abc", 1);
		expect(zConst.zodType().validate("abc")).toBe(true);
		expect(zConst.zodType().validate("x")).toBe(false);
		expect(zConst.zodType().validate(10)).toBe(false);
	});

	test("schema validate property, on itself", () => {
		fc.assert(
			fc.property(fc.anything(), (value) =>
				s.constant(value, null).zodType().validate(value),
			),
		);
	});
	test("schema validate property, against values in general", () => {
		fc.assert(
			fc.property(
				fc.anything(),
				fc.anything(),
				(value, other) =>
					s.constant(value, null).zodType().validate(other) ===
					Object.is(value, other),
			),
		);
	});
});

describe("atomic", () => {
	const num = atomicWithZod(z.number());
	const zNum = num.zodType();
	test("number schema, examples", () => {
		expect(zNum).toBeDefined();
		expect(zNum.validate(123)).toBe(true);
		expect(zNum.validate(null)).toBe(false);
		expect(zNum.validate(undefined)).toBe(false);
		expect(zNum.validate(true)).toBe(false);
		expect(zNum.validate("test")).toBe(false);
		expect(zNum.validate({})).toBe(false);
	});

	test.each([
		[
			"number",
			atomicWithZod(z.number()),
			(x: unknown) => typeof x === "number" && Number.isFinite(x),
		],
		[
			"string",
			atomicWithZod(z.string()),
			(x: unknown) => typeof x === "string",
		],
		[
			"bigint",
			atomicWithZod(z.bigint()),
			(x: unknown) => typeof x === "bigint",
		],
	])("%s schema validate property", (_name, a, check) => {
		fc.assert(
			fc.property(fc.anything(), (x) => check(x) === a.zodType().validate(x)),
		);
	});
});

describe("optional", () => {
	test("optional number schema, examples", () => {
		const num = s.optional(atomicWithZod(z.number()));
		const zNum = num.zodType();
		expect(zNum).toBeDefined();
		expect(zNum.validate(undefined)).toBe(true);
		expect(zNum.validate(123)).toBe(true);
		expect(zNum.validate(null)).toBe(false);
		expect(zNum.validate(true)).toBe(false);
		expect(zNum.validate("test")).toBe(false);
		expect(zNum.validate({})).toBe(false);
	});
});

describe("single key", () => {
	test("single key schema, examples", () => {
		const sk = s.singleKey("test", atomicWithZod(z.number()));
		const zSk = sk.zodType();
		expect(zSk).toBeDefined();
		expect(zSk.validate(undefined)).toBe(false);
		expect(zSk.validate(123)).toBe(false);
		expect(zSk.validate({ test: 123 })).toBe(true);
		expect(zSk.validate({ test: "" })).toBe(false);
		expect(zSk.validate({ abc: 123 })).toBe(false);
		expect(zSk.validate({ test: 123, extra: "" })).toBe(false);
	});
});

describe("record", () => {
	const rec = s.record({
		num: atomicWithZod(z.number()),
		str: atomicWithZod(z.string()),
	});
	test("record schema, examples", () => {
		const zRec = rec.zodType();
		expect(zRec).toBeDefined();
		expect(
			zRec.validate({
				num: 1,
				str: "",
			}),
		).toBe(true);
		// wrong values
		expect(
			zRec.validate({
				num: 1,
				str: null,
			}),
		).toBe(false);
		expect(
			zRec.validate({
				num: "",
				str: "",
			}),
		).toBe(false);

		// missing keys
		expect(
			zRec.validate({
				str: "",
			}),
		).toBe(false);
		expect(
			zRec.validate({
				num: 1,
			}),
		).toBe(false);

		// extra keys
		expect(
			zRec.validate({
				num: 1,
				str: "",
				test: null,
			}),
		).toBe(false);
	});
});

describe("tuple", () => {
	const tup = s.tuple([atomicWithZod(z.number()), atomicWithZod(z.string())]);
	test("tuple schema, examples", () => {
		const zTup = tup.zodType();
		expect(zTup).toBeDefined();
		expect(zTup.validate([1, ""])).toBe(true);
		// wrong values
		expect(zTup.validate([1, null])).toBe(false);
		expect(zTup.validate(["", ""])).toBe(false);

		// fewer elements
		expect(zTup.validate([1])).toBe(false);

		// extra elemeents
		expect(zTup.validate([1, "", null])).toBe(false);
	});
});

describe("union", () => {
	const unionByTypeof = s.union(
		{
			boolean: atomicWithZod(z.boolean()),
			number: atomicWithZod(z.number()),
			string: atomicWithZod(z.string()),
		},
		(x) => typeof x as "boolean" | "number" | "string",
	);
	const zUnion = unionByTypeof.zodType();
	test("union by typeof schema, validate property", () => {
		fc.property(fc.anything(), (x) => {
			const res = zUnion.validate(x);
			const check =
				typeof x === "boolean" ||
				typeof x === "number" ||
				typeof x === "string";
			return res === check;
		});
	});
});

describe("tagged union", () => {
	const taggedUnionByTypeof = s.taggedUnion({
		boolean: atomicWithZod(z.boolean()),
		number: atomicWithZod(z.number()),
		string: atomicWithZod(z.string()),
	});
	const zUnion = taggedUnionByTypeof.zodType();
	test("tagged union by typeof schema, validate property on valid cases", () => {
		fc.property(
			fc.oneof(
				fc.record({ boolean: fc.boolean() }),
				fc.record({
					number: fc.oneof(fc.integer(), fc.float({ min: -1e8, max: 1e8 })),
				}),
				fc.record({ string: fc.string() }),
			),
			(x) => zUnion.validate(x),
		);
	});
	test("tagged union by typeof schema, validate property on invalid cases (wrong keys)", () => {
		fc.property(
			fc.oneof(
				fc.record({ boolean: fc.string() }),
				fc.record({ boolean: fc.float({ min: -1e8, max: 1e8 }) }),
				fc.record({ string: fc.boolean() }),
				fc.record({ string: fc.float({ min: -1e8, max: 1e8 }) }),
				fc.record({ number: fc.string() }),
				fc.record({ number: fc.boolean() }),
			),
			(x) => !zUnion.validate(x),
		);
	});
});
