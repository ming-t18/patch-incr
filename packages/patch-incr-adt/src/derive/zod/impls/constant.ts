import { z } from "zod";
import { AConstant } from "@/constant";
import type { Zod } from "../types";

declare module "@/constant" {
	export interface AConstant<T, D> {
		zodType(): Zod<T>;
	}
}

AConstant.prototype.zodType = function <T, D>(this: AConstant<T, D>): Zod<T> {
	const value = this.value;
	if (typeof value === "string") {
		// @ts-expect-error Don't know how to fix this
		return z.literal(value);
	}
	return z.any().check(z.refine<T>((x) => x === value));
};
