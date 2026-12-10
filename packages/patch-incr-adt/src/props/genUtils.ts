import fc, { type Arbitrary as Arb } from "fast-check";
import type { $A, $T } from "@/types/algebra";

export type { Arbitrary as Arb } from "fast-check";

import "./types";
import type { DRO } from "@/types/algebra";
import { atomicWithGen } from "./gen";

export const arbDRO = <A extends $A, T extends $T<A> = $T<A>>(
	gen: Arb<T>,
	depth = DEFAULT_DEPTH,
): Arb<DRO<T>> => {
	const a = atomicWithGen(gen);
	return arbEmptyOrReplace(a, a.getArbApply().arbValue(depth));
};

export const arbEmptyOrReplace = <A extends $A, T extends $T<A> = $T<A>>(
	apply: A,
	gen: Arb<T>,
): Arb<DRO<T>> => {
	return fc.oneof(
		{ weight: 1, arbitrary: fc.constant(apply.empty) },
		{
			weight: 5,
			arbitrary: gen.map(apply.fromReplace, apply.isReplace as never),
		},
	);
};

export { mapShape, mapShapeTuple } from "@/helpers/shape";

export const DRO_WEIGHT = 3;

export const MAX_ARRAY_LEN = 32;

export const ARB_VALUE_DEPTH = 10;

export const DEFAULT_DEPTH = 8;
