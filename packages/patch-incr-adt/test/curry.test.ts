import { describe, expect, test } from "bun:test";
import fc from "fast-check";
import { composer } from "funcs/compose/chain";
import * as C from "@/curry";
import * as f from "@/funcs";
import * as s from "@/index";
import * as p from "@/props";
import { testCasesIF } from "./fastCheck/testPropsIF.test";

const propsApplyFuncNonCurriedA = <A extends p.AnyHasArbApply, B extends s.$A>(
	func: s.IFA<A, B>,
) => {
	describe("applyFuncA", () => {
		const { input, output } = func;
		const fn = C.func(input, output, s.IFKind.IFA);
		const app = C.applyFuncA(fn, input, output);
		test("apply equivalence", () => {
			fc.assert(
				fc.property(p.genValueFromApply(input), (x) => {
					expect(app.evaluate([C.wrapFunc(func), x])).toEqual(func.evaluate(x));
				}),
			);
		});

		test("forward equivalence", () => {
			fc.assert(
				fc.property(p.genValueWithChange(input), ({ x, dx }) => {
					const dy1 = func.forward(x, dx);
					const dy2 = app.forward([C.wrapFunc(func), x], [null, dx]);
					expect(dy1).toEqual(dy2);
				}),
			);
		});
	});
};

/** `f(x, y) = [curry(f)(y)](x)` */
const propsApplyFuncCurriedA = <
	X extends p.AnyHasArbApply,
	Y extends p.AnyHasArbApply,
	Z extends p.AnyHasArbApply,
>(
	func: s.IFA<s.APair<X, Y>, Z>,
) => {
	const {
		input: {
			shape: [input, y],
		},
		output,
	} = func;
	const fn: C.AFuncA<X, Z> = C.func(input, output, s.IFKind.IFA);
	const app = C.applyFuncA(fn, input, output);
	test("apply equivalence: curry(func, y)(x) = func(x, y)", () => {
		fc.assert(
			fc.property(
				p.genValueFromApply(input),
				p.genValueFromApply(y),
				(x, c) => {
					expect(app.evaluate([C.wrapCurry(func, c), x])).toEqual(
						func.evaluate([x, c]),
					);
				},
			),
		);
	});

	test("forward equivalence on x", () => {
		fc.assert(
			fc.property(
				p.genValueWithChange(input),
				p.genValueFromApply(y),
				({ x, dx }, c) => {
					const dy1 = func.forward([x, c], [dx, null]);
					const dy2 = app.forward([C.wrapCurry(func, c), x], [null, dx]);
					expect(dy1).toEqual(dy2);
				},
			),
		);
	});

	test("forward equivalence on c", () => {
		fc.assert(
			fc.property(
				p.genValueFromApply(input),
				p.genValueWithChange(y),
				(x, { x: c, dx: dc }) => {
					const dy1 = func.forward([x, c], [null, dc]);
					const dy2 = app.forward(
						[C.wrapCurry(func, c), x],
						[C.wrapDCurry(y, dc), null],
					);
					expect(dy1).toEqual(dy2);
				},
			),
		);
	});

	test("forward equivalence on both x and c", () => {
		fc.assert(
			fc.property(
				p.genValueWithChange(input),
				p.genValueWithChange(y),
				({ x, dx }, { x: c, dx: dc }) => {
					const dy1 = func.forward([x, c], [dx, dc]);
					const dy2 = app.forward(
						[C.wrapCurry(func, c), x],
						[C.wrapDCurry(y, dc), dx],
					);
					expect(dy1).toEqual(dy2);
				},
			),
		);
	});
};

const inputPair = s.pair(
	p.string({ maxLength: 50, unit: "grapheme-ascii" }),
	p.integer({ min: 0, max: 50 }),
);
const swapped = s.Pair.flip(inputPair);
const fst: s.IFA<typeof inputPair, s.AAtomic<string>> = s.Pair.fst(inputPair);
const swap: s.IFA<typeof inputPair, typeof swapped> = s.Pair.comm(inputPair);
const lenGt: s.IFA<typeof inputPair, s.AAtomic<boolean>> = f.atomicFuncA(
	inputPair,
	p.boolean(),
	([s, n]) => s.length > n,
);
describe("apply non-curried", () => {
	describe("Pair.fst", () => {
		propsApplyFuncNonCurriedA(fst);
	});
	describe("Pair.swap", () => {
		propsApplyFuncNonCurriedA(swap);
	});
	describe("lenGt: t[0].length > t[1]", () => {
		propsApplyFuncNonCurriedA(lenGt);
	});
});

describe("apply curried", () => {
	describe("Pair.fst", () => {
		propsApplyFuncCurriedA(fst);
	});
	describe("Pair.swap", () => {
		propsApplyFuncCurriedA(swap);
	});
	describe("lenGt: t[0].length > t[1]", () => {
		propsApplyFuncCurriedA(lenGt);
	});
});

describe("filter array by apply", () => {
	const [str, num] = inputPair.shape;
	const bool = s.boolean();
	const arrStr = s.array(str);
	const makeCurried: s.IFA<
		typeof num,
		C.AFuncA<typeof str, s.AAtomic<boolean>>
	> = C.partialAppFixedFunc(lenGt);

	// (arr, n) => arr.filter(x => x.length > n)
	const func = composer(s.FArray.ofArray(arrStr).distr(inputPair.shape[1]))
		.pipe((arrP) => {
			const fa = s.FArray.ofArray(arrP);
			return fa.map(
				composer(s.Pair.second(arrP.inner)(makeCurried))
					.pipe((t) => s.Pair.comm(t))
					.build(),
			);
		})
		.pipe((arr) => {
			const el = arr.inner;
			const fa = s.FArray.ofArray(arr);
			return fa.map(
				s.Pair.fork(el)(
					s.Pair.snd(el),
					C.applyFuncA(makeCurried.output, str, bool),
				),
			);
		})
		.pipe((arr) => s.Arr.filter(arr)((x) => x[1]))
		.pipe((arr) => s.Arr.map(arr)(s.Pair.fst(arr.inner)))
		.build();

	test("should match the non-incremental implementation", () => {
		fc.assert(
			fc.property(p.genValueFromApply(func.input), (x) => {
				const [arr, n] = x;
				// func is IFR
				expect(func.evaluate(x)[0]).toEqual(arr.filter((x) => x.length > n));
			}),
		);
	});
	testCasesIF(func);
});
