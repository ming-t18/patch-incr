import { mapShape } from "helpers/shape";
import type { DeriveRecordValue } from "record/types";
import { z } from "zod";
import { toApply } from "@/helpers/apply";
import type { $A, $T } from "@/types/algebra";
import { AUnion, type DeriveUnionValue } from "@/union";
import type { Zod } from "../types";

declare module "@/union" {
	export interface AUnion<
		Shape extends Record<Key, $A>,
		Key extends keyof Shape = keyof Shape,
		D extends UnionDisc<DeriveUnionValue<Shape, Key>, Key> = UnionDisc<
			DeriveUnionValue<Shape, Key>,
			Key
		>,
	> {
		zodType(strict?: boolean): Zod<DeriveUnionValue<Shape, Key>>;
	}
}

AUnion.prototype.zodType = function <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
>(
	this: AUnion<Shape, Key>,
	strict = false,
): Zod<DeriveRecordValue<Shape, Key>> {
	return z.union(
		// biome-ignore lint/suspicious/noExplicitAny: to avoid checking
		Object.values<Zod<any>>(
			mapShape<Shape, { [k in Key]: Zod<$T<Shape[k]>> }, Key>((_k, v) => {
				const zInner = toApply(v).zodType?.();
				if (!zInner && strict) {
					throw new Error();
				}
				return zInner ?? z.any();
			}, this.shape),
		),
	);
};
