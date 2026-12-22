import z from "zod";
import { toApply } from "@/helpers/apply";
import { AOptional } from "@/optional";
import type { $A, $T } from "@/types/algebra";
import type { Zod } from "../types";

declare module "@/optional" {
	interface AOptional<A extends $A> {
		zodType(strict?: boolean): Zod<$T<AOptional<A>>>;
	}
}

AOptional.prototype.zodType = function <A extends $A>(
	this: AOptional<A>,
	strict = false,
): Zod<$T<AOptional<A>>> {
	const zInner = toApply(this.inner).zodType?.();
	if (!zInner && strict) {
		throw new Error();
	}
	return (zInner ?? z.any()).optional();
};
