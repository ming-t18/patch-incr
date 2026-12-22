import type { z } from "zod";
import type { $A, $T, Apply } from "@/types/algebra";

export type Zod<T> = z.ZodType<T, unknown>;

// biome-ignore lint/suspicious/noExplicitAny: intentional
export type AnyZod = Zod<any>;

/**
 * The function implementing `HasZod['zodType']`.
 *
 * Returns the Zod schema validating the value-type (`T`) of a particular `Apply<T, DT>`.
 *
 * ## Strictness
 * In non-strict mode, absent `zodType` implementations of the children types
 * results in `z.any()` being used as placeholders.
 *
 * In strict mode, absent `zodType` implementations throws an exception.
 *
 * @param strict Strict mode, default `false`.
 */
export type ZodType<T> = (strict?: boolean) => Zod<T>;

export interface HasZod<A extends $A> extends Apply<A> {
	zodType?: (strict?: boolean) => Zod<$T<A>>;
	// zodChange?: (strict?: boolean) => Zod<$D<A>>;
}

declare module "@/types/algebra" {
	interface Apply<T, DT> {
		zodType?: ZodType<T> | undefined;
		// zodChange?: (() => Zod<DT>) | undefined;
	}
}
