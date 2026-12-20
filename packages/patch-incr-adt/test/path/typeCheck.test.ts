import { describe, test } from "bun:test";
import type {
	DeriveKey as DeriveKeys,
	DeriveShaped,
	GetHelper,
} from "@/derive/shaped";
import * as s from "@/index";
import type * as ds from "@/path/reshapeUtils";
import type {
	$Get,
	$Key as $Keys,
	$Paths,
	$Shape,
	KInner,
	Reshape,
} from "@/path/types";
import * as p from "@/props";

const item = s.record({
	id: p.integer(),
	done: p.boolean(),
	description: p.string(),
});

const tup = s.tuple([p.integer(), p.boolean(), p.string()]);

const arrOfItem = s.array(item);

const tup1 = s.tuple([arrOfItem, item, p.bigInt()]);

const either1 = s.either(p.integer(), p.boolean());

const opt1 = s.optional(p.string());

type _PathsE = $Paths<typeof either1>;

type _Paths = $Paths<typeof tup1>;

describe("$Get/$Keys", () => {
	test.skip("type checking, record", () => {
		type KeyOfRecord = $Keys<typeof item>;
		const _shouldTypeCheck: KeyOfRecord = "done";

		type _ShapedOfRecord = GetHelper<$Shape<typeof item>, KeyOfRecord, "done">;

		type ATypeOfDone = $Get<typeof item, "done">;
		const _bool: ATypeOfDone = p.boolean();
	});

	test.skip("type checking, array", () => {
		// typeof item
		type AInner = $Get<typeof arrOfItem, KInner>;
		const _shouldTypeCheckInner: s.$T<AInner> = {
			id: 0,
			done: false,
			description: "",
		};

		type InnerDone = $Get<$Get<typeof arrOfItem, KInner>, "done">;
		const _shouldTypeCheck: s.$T<InnerDone> = false;
	});

	test.skip("type checking, tuple", () => {
		// '0' | '1' | '2'
		type K = $Keys<typeof tup>;
		type _ST = $Shape<typeof tup>;
		const _shouldTypeCheckKey: K = "2";
		// @ts-expect-error K should not be a general type
		const _shouldNotTypeCheckKey: K = "3";

		type T0 = $Get<typeof tup, "0">;
		type T1 = $Get<typeof tup, "1">;
		type T2 = $Get<typeof tup, "2">;
		const _shouldTypeCheck = [
			1 satisfies s.$T<T0>,
			false satisfies s.$T<T1>,
			"" satisfies s.$T<T2>,
		];
	});

	test.skip("type checking, either", () => {
		type L = $Get<typeof either1, "left">;
		type R = $Get<typeof either1, "right">;
		const _l: s.$T<L> = 1;
		const _r: s.$T<R> = true;
	});

	test.skip("type checking, optional", () => {
		type T = $Get<typeof opt1, KInner>;
		const _t: s.$T<T> = "string";
	});
});

describe("reshaping, type checking only", () => {
	test.skip("enumerating all paths for atomic types", () => {
		const _never: DeriveShaped<s.AZero> = null as never;
		const _never1: $Keys<s.AZero> = null as never;
		const _empty: $Paths<s.AZero> = [] as const;
	});

	test.skip("updating shape with Reshape", () => {
		type ShapeItemWithoutId = Omit<$Shape<typeof item>, "id">;
		type ItemWithoutId = Reshape<typeof item, ShapeItemWithoutId>;
		const _item1: ItemWithoutId = s.record({
			done: p.boolean(),
			description: p.string(),
		});
		// 'done' | 'description'
		type KeyOfItem1 = $Keys<typeof _item1>;
		const _shouldTypeCheckKey: KeyOfItem1 = "description" as const;
		// @ts-expect-error not assignable
		const _shouldNotTypeCheckKey: KeyOfItem1 = "id" as const;
		// @ts-expect-error not assignable
		const _item1ShouldFail: ItemWithoutId = s.record({ test: p.bigInt() });
	});

	test.skip("reshape at key or path, array only", () => {
		type AArr2D = s.AArray<s.AArray<s.AAtomic<string>>>;
		type _Ps = $Paths<AArr2D>;
		const _reshaped0: ds.ReshapeAtPath<
			AArr2D,
			[],
			s.AAtomic<string>
		> = s.string();
		const _reshaped1: ds.ReshapeAtPath<
			AArr2D,
			[KInner],
			s.AAtomic<string>
		> = s.array(s.string());
		const _reshaped2: ds.ReshapeAtPath<
			AArr2D,
			[KInner, KInner],
			s.AAtomic<number>
		> = s.array(s.array(s.number()));
	});

	test.skip("reshape at key or path, record and array", () => {
		type TestReshapeInner = ds.ReshapeInner<
			s.AArray<s.AAtomic<string>>,
			s.AAtomic<number>
		>;
		const _reshapedInner: TestReshapeInner = s.array(s.number());
		type ARecordBefore = s.ARecord<{
			str: s.AAtomic<string>;
			bool: s.AArray<s.AAtomic<boolean>>;
		}>;
		type ATestReshape = Reshape<
			ARecordBefore,
			{ str: s.AAtomic<string>; bool: s.AAtomic<boolean>; zero: s.AZero }
		>;
		const reshaped: ATestReshape = s.record({
			str: s.string(),
			bool: s.boolean(),
			zero: s.zeroType,
		});

		type ATestReshapeAtKey = ds.ReshapeAtKey<
			ARecordBefore,
			"bool",
			s.AAtomic<boolean>
		>;
		const _reshapedAtKey: ATestReshapeAtKey = s.record({
			str: s.string(),
			bool: s.boolean(),
			zero: s.zeroType,
		});
		type ATestReshapeAtKeyAdd = ds.ReshapeAtKey<
			ATestReshapeAtKey,
			"zero",
			s.AZero
		>;

		type Ks = $Keys<ARecordBefore>;
		type _As = { [k in Ks]: $Get<ARecordBefore, k> };
		type _Ps = $Paths<ARecordBefore>;
		const _reshapedAtKeyAdd: ATestReshapeAtKeyAdd = reshaped;

		type AReshapedImmediate = ds.ReshapeAtPath<
			ARecordBefore,
			["bool"],
			s.AArray<s.AAtomic<string>>
		>;
		const _reshaped1: AReshapedImmediate = s.record({
			str: s.string(),
			bool: s.array(s.string()),
		});
		type AReshapedElem = ds.ReshapeAtPath<
			ARecordBefore,
			["bool", KInner],
			s.AArray<s.AAtomic<boolean>>
		>;
		const _reshaped2: AReshapedElem = s.record({
			str: s.string(),
			bool: s.array(s.array(s.boolean())),
		});
	});

	test.skip("reshaping at key of path, tuples only", () => {
		const p1 = s.pair(
			s.number(),
			s.tuple([s.nullType(), s.boolean(), s.number()]),
		);
		type _R1 = Reshape<typeof p1, [ReturnType<typeof s.nullType>], "0">;
		type _SP = DeriveShaped<typeof p1>;
		const _ks: DeriveKeys<typeof p1> = "1" as "0" | "1";
		const _k: $Keys<typeof p1> = "0" as "0" | "1";
		type Paths = $Paths<typeof p1>;
		const _allPaths: Paths[] = [
			[],
			["0"],
			["1"],
			["1", /* autocomplete starts after open quote */ "0"],
			["1", "1"],
			["1", "2"],
		];

		type _RK = ds.ReshapeAtKey<typeof p1, "0", s.AAtomic<string>>;
		const _reshape0: ds.ReshapeAtPath<
			typeof p1,
			["0"],
			s.AAtomic<string>
		> = s.pair(s.string(), p1.shape[1]);
		const _reshape1: ds.ReshapeAtPath<
			typeof p1,
			["1"],
			s.AAtomic<string>
		> = s.pair(p1.shape[0], s.string());
	});

	test.skip("reshaping unions", () => {
		const u1 = s.union(
			{
				object: s.record({
					a: s.boolean(),
					b: s.array(s.pair(s.number(), s.nullType())),
				}),
				string: s.string(),
				boolean: s.boolean(),
			},
			(x) => typeof x as "object" | "string" | "boolean",
		);
		type Paths = $Paths<typeof u1>;
		const _allPaths: Paths[] = [
			[],
			["object"],
			["object", /* autocomplete after open quote: "a", "b" */ "a"],
			["object", "b"],
			// KInner doesn't have a value (declared only)
			["object", "b", Symbol() as KInner],
			["object", "b", Symbol() as KInner, "0"],
			["object", "b", Symbol() as KInner, "1"],
			["string"],
			["boolean"],
		];
	});
});
