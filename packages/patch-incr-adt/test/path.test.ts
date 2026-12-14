// @ts-nocheck TODO fix type checking
import { describe, test } from "bun:test";
import type {
	$Get,
	$Key,
	$Paths,
	GetKeyed,
	KInner,
	WithShape,
} from "path/types";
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
		type KeyOfRecord = GetKeyed<typeof item>["key"];
		const _shouldTypeCheck: KeyOfRecord = "done";

		type ATypeOfDone = $Get<typeof item, "done">;
		const _bool: ATypeOfDone = p.boolean();

		type ShapeItemWithoutId = Omit<GetKeyed<typeof item>["shape"], "id">;
		type ItemWithoutId = WithShape<typeof item, ShapeItemWithoutId>;
		const _item1: ItemWithoutId = s.record({
			done: p.boolean(),
			description: p.string(),
		});
		type KeyOfItem1 = GetKeyed<typeof _item1>["key"];
		const _shouldTypeCheckKey: KeyOfItem1 = "description" as const;
		// @ts-expect-error not assignable
		const _shouldNotTypeCheckKey: KeyOfItem1 = "id" as const;
		// @ts-expect-error not assignable
		const _item1ShouldFail: ItemWithoutId = s.record({
			test: p.bigInt(),
		});
	});

	test.skip("type checking, array", () => {
		// typeof item
		type Inner = $Get<typeof arrOfItem, KInner>;
		// typeof p.boolean()
		type InnerDone = $Get<$Get<typeof arrOfItem, KInner>, "done">;
		const _shouldTypeCheck: [s.$T<Inner>, s.$T<InnerDone>] = [
			{ id: 0, done: false, description: "" },
			false,
		];
	});

	test.skip("type checking, tuple", () => {
		type T0 = $Get<typeof tup, "0">;
		type T1 = $Get<typeof tup, "1">;
		type T2 = $Get<typeof tup, "2">;
		// '0' | '1' | '2'
		type K = $Key<typeof tup>;
		const _shouldTypeCheckKey: K = "2";
		const _shouldTypeCheck = [
			1 satisfies s.$T<T0>,
			false satisfies s.$T<T1>,
			"" satisfies s.$T<T2>,
		];
	});

	test.skip("type checking, either", () => {
		type L = $Get<$Get<typeof either1, "left">, KInner>;
		type R = $Get<$Get<typeof either1, "right">, KInner>;
		const _l: s.$T<L> = 1;
		const _r: s.$T<R> = true;
	});

	test.skip("type checking, optional", () => {
		type T = $Get<typeof opt1, KInner>;
		const _t: s.$T<T> = "string";
	});
});
