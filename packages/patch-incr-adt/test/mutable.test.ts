import { describe, it } from "bun:test";
import type { $Mut } from "types/mutable";
import * as s from "@/index";
import * as p from "@/props";

describe.skip("mutable", () => {
	it("type checking", () => {
		const Bool = p.boolean();
		const _bv: $Mut<typeof Bool> = false as boolean;

		const Pair = s.pair(Bool, s.pair(p.string(), s.nullType()));
		const _pv: $Mut<typeof Pair> = [false, ["test", null]] as [
			boolean,
			[string, null],
		];
		_pv[1][0] = "a";

		const Either = s.either(p.string(), p.integer());
		const ev: $Mut<typeof Either> = { left: " " };
		ev.left = "a";

		const Rec = s.record({ bool: Bool, either: Either });
		const rec: $Mut<typeof Rec> = { bool: false, either: { right: 5 } };
		rec.bool = true;
		rec.either = { left: "" };

		const Union = s.union({ bool: Bool, either: Either }, (x) =>
			typeof x === "boolean" ? "bool" : "either",
		);
		const _union: $Mut<typeof Union> = false;

		const Arr = s.array(s.pair(p.boolean(), p.string()));
		const _arr: $Mut<typeof Arr> = [
			[true, "x"],
			[true, "y"],
			[false, "z"],
		];
		_arr[0] = [false, "w"];
		(_arr[1] as $Mut<typeof Arr.inner>)[1] = "";
	});
});
