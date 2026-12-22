import { z } from "zod";
import { toApply } from "@/helpers/apply";
import { makeReplaceOnly } from "@/replaceOnly";
import type { $A, $T, DRO } from "@/types";
import type { Zod } from "./types";

export const dro = <T>(schema: Zod<T>): Zod<DRO<T>> =>
	z.nullable(z.strictObject(makeReplaceOnly(schema)));

export const unwrapZodType = <A extends $A>(
	apply: A,
	strict: boolean,
): Zod<$T<A>> => {
	const inner = toApply(apply).zodType?.(strict);
	if (!inner && strict) {
		throw new TypeError("Zod schema is not defined (thrown on strict mode)");
	}
	return inner ?? z.any();
};
