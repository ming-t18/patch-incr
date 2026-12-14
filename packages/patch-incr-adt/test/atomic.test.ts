import { describe, it } from "bun:test";
import * as p from "@/props";
import { testCasesPropsApply } from "./fastCheck/testPropsApply.test";

describe("atomic", () => {
	it.skip("type checking on arb", () => {
		const b = p.boolean();
		const _f: p.ImplsGetArbApply<typeof b> = true;
		const _shouldPassTypeCheck = p.boolean().getArbApply() satisfies p.ArbApply<
			typeof b
		>;
	});

	describe("boolean", () => {
		testCasesPropsApply(p.boolean());
	});

	describe("bigint", () => {
		testCasesPropsApply(p.bigInt());
	});

	describe("string", () => {
		testCasesPropsApply(p.string());
	});
});
