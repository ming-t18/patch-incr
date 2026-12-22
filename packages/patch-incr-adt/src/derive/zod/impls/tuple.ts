import { z } from "zod";
import { mapShapeTuple } from "@/helpers/shape";
import type { AnyTuple, DeriveTupleValue } from "@/tuple";
import { ATuple } from "@/tuple/tuple";
import type { $A, $T } from "@/types/algebra";
import type { Zod } from "../types";
import { unwrapZodType } from "../utils";

declare module "@/tuple/tuple" {
	export interface ATuple<Shape> {
		zodType(strict?: boolean): Zod<DeriveTupleValue<Shape>>;
	}
}

type MapTupleToZod<Shape extends AnyTuple<$A>> = Shape extends []
	? []
	: Shape extends [infer E extends $A, ...infer Rest extends AnyTuple<$A>]
		? [Zod<$T<E>>, ...MapTupleToZod<Rest>]
		: never;

ATuple.prototype.zodType = function <Shape extends AnyTuple<$A>>(
	this: ATuple<Shape>,
	strict = false,
): Zod<DeriveTupleValue<Shape>> {
	// @ts-expect-error Can't be checked
	return z.tuple(
		mapShapeTuple<Shape, MapTupleToZod<Shape>>(
			// @ts-expect-error Can't fix the callback type
			(_k, v) => unwrapZodType(v, strict),
			this.shape,
		),
	);
};
