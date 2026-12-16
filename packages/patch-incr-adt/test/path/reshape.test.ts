import { describe, expect, test } from "bun:test";
import fc from "fast-check";
import * as s from "@/index";

// Required for `reshapeInner` method to be available
import "@/path/reshape";

const arbAAtomic = fc
	.constantFrom<() => s.$A>(
		() => s.atomic(),
		() => s.constant(null, null),
	)
	.map(
		(x) => x(),
		(y) => () => y as s.$A,
	);

const _arbTupleShape = <A extends s.$A>(
	inner: fc.Arbitrary<A>,
	constraints?: fc.ArrayConstraints,
): fc.Arbitrary<s.Tuple<A>> =>
	fc.array(inner, constraints) satisfies fc.Arbitrary<
		A[]
	> as fc.Arbitrary<never>;

const arbShapeKey = fc.string({
	unit: "grapheme-ascii",
	minLength: 1,
	maxLength: 8,
});

/** @returns A generator with record shapes. Will not generate empty shapes. */
const arbRecordShape = <A extends s.$A = s.$A, K extends string = string>(
	inner: fc.Arbitrary<A>,
	arbKey: fc.Arbitrary<K>,
	constraintsOnPairs?: fc.ArrayConstraints,
): fc.Arbitrary<Record<K, A>> =>
	fc
		.array(fc.tuple(arbKey, inner), constraintsOnPairs)
		.filter((x) => x.length > 0)
		.map((pairs): Record<K, A> => {
			const shape: Record<K, A> = {} as never;
			for (const [k, v] of pairs) {
				shape[k] = v;
			}
			return shape;
		});

const arbAWithInnerFunc = fc.constantFrom<
	(inner: s.$A) => s.AOptional<s.$A> | s.AArray<s.$A> | s.AArrayStack<s.$A>
>(s.optional, s.array, s.arrayStack);

const arbAWithShapeFunc = fc.constantFrom<
	<Shape extends Record<Key, s.$A>, Key extends string>(
		shape: Shape,
	) => s.ARecord<Shape> | s.ATaggedUnion<Shape>
>(s.record, s.taggedUnion);

const arbAWithInner = (arbC = arbAAtomic) =>
	fc.tuple(arbAWithInnerFunc, arbC).map(([f, a]) => f(a));

const arbRecordShapeDefault = () => arbRecordShape(arbAAtomic, arbShapeKey);
const arbAWithRecordShape = (
	arbShape = arbRecordShapeDefault(),
): fc.Arbitrary<
	s.ARecord<Record<string, s.$A>> | s.ATaggedUnion<Record<string, s.$A>>
> => fc.tuple(arbAWithShapeFunc, arbShape).map(([f, s]) => f(s));

describe("reshape inner", () => {
	test("reshape with inner example", () => {
		const opt = s.optional(s.atomic<string>());
		const opt1 = opt.reshapeInner(s.pair(s.atomic<number>(), s.nullType()));
		expect(opt1.inner).not.toEqual(opt.inner);
	});

	test("reshape inner replaces with updated inner", () => {
		fc.assert(
			fc.property(arbAWithInner(), arbAAtomic, (a0, inner1) => {
				const inner0 = a0.inner;
				const a1 = a0.reshapeInner(inner1);
				fc.pre(inner0 !== inner1);
				return a1 !== a0 && a1.inner !== inner0 && a0.inner === inner0;
			}),
		);
	});
});

describe("reshape shaped", () => {
	test("reshape with shaped example, record", () => {
		const rec = s.record({ str: s.atomic<string>(), num: s.atomic<number>() });
		const rec1 = rec.reshape({ num: s.atomic<number>(), test: s.nullType() });
		expect(rec1.shape).not.toEqual(rec.shape);
		expect(rec1.shape).toMatchObject({ num: {}, test: {} });
	});

	test("reshape with shaped example, tagged union", () => {
		const rec = s.taggedUnion({
			str: s.atomic<string>(),
			num: s.atomic<number>(),
		});
		const rec1 = rec.reshape({ num: s.atomic<number>(), test: s.nullType() });
		expect(rec1.shape).not.toEqual(rec.shape);
		expect(rec1.shape).toMatchObject({ num: {}, test: {} });
	});

	test("reshape shaped replaces with updated shape", () => {
		fc.assert(
			fc.property(
				arbAWithRecordShape(),
				arbRecordShapeDefault(),
				(a0, shape1) => {
					const shape0 = a0.shape;
					expect(shape0).toBeTruthy();
					const a1 = a0.reshape(shape1);
					expect(a1).toBeTruthy();
					return (
						a1 instanceof a0.constructor &&
						a1 !== a0 &&
						a1.shape !== shape0 &&
						a0.shape === shape0
					);
				},
			),
		);
	});
});
