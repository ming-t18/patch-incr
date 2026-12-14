import { describe, test } from "bun:test";
import type { GetHelper } from "derive/shaped";
import type { $Get, $Key, $Paths, $Shape, KInner } from "path/types";
import * as s from "@/index";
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
		type KeyOfRecord = $Key<typeof item>;
		const _shouldTypeCheck: KeyOfRecord = "done";

		type _ShapedOfRecord = GetHelper<$Shape<typeof item>, KeyOfRecord, "done">;

		type ATypeOfDone = $Get<typeof item, "done">;
		const _bool: ATypeOfDone = p.boolean();

		// TODO fix reshaping
		// type ShapeItemWithoutId = Omit<$Shape<typeof item>, "id">;
		// type ItemWithoutId = WithShape<typeof item, ShapeItemWithoutId>;
		// const _item1: ItemWithoutId = s.record({
		// 	done: p.boolean(),
		// 	description: p.string(),
		// });
		// type KeyOfItem1 = $Key<typeof _item1>;
		// const _shouldTypeCheckKey: KeyOfItem1 = "description" as const;
		// // @ts-expect-error not assignable
		// const _shouldNotTypeCheckKey: KeyOfItem1 = "id" as const;
		// // @ts-expect-error not assignable
		// const _item1ShouldFail: ItemWithoutId = s.record({ test: p.bigInt(), });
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
		type K = $Key<typeof tup>;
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
