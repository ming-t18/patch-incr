import { z } from "zod";
import { mapShape } from "@/helpers/shape";
import { ARecord } from "@/record";
import type { DeriveRecordValue } from "@/record/types";
import type { $A, $T } from "@/types/algebra";
import type { Zod } from "../types";
import { unwrapZodType } from "../utils";

declare module "@/record" {
	export interface ARecord<
		Shape extends Record<Key, $A>,
		Key extends keyof Shape = keyof Shape,
	> {
		zodType(strict?: boolean): Zod<DeriveRecordValue<Shape, Key>>;
	}
}

ARecord.prototype.zodType = function <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
>(
	this: ARecord<Shape, Key>,
	strict = false,
): Zod<DeriveRecordValue<Shape, Key>> {
	// @ts-expect-error string key requirement breaking the type check
	return z.strictObject(
		mapShape<Shape, { [k in Key]: Zod<$T<Shape[k]>> }, Key>(
			(_k, v) => unwrapZodType(v, strict),
			this.shape,
		),
	);
};
