import { type AAtomic, atomic } from "@/atomic";
import type { Zod } from "../types";

export const atomicWithZod = <T>(
	schema: Zod<T>,
): AAtomic<T> & { zodType(): Zod<T> } => {
	const a = atomic(true) as AAtomic<T> & { zodType(): Zod<T> };
	a.zodType = () => schema;
	return a;
};
