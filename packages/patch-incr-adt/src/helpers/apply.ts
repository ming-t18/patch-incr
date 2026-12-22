import type { $A, $D, $T, Apply } from "@/types";

/**
 * Unwraps the existential type `$A = exists T, DT. Apply<T, DT>`
 * assuming you know the correct `T, DT`.
 */
export const toApply = <A extends $A, T = $T<A>, DT = $D<A>>(
	a: A,
): Apply<T, DT> => {
	return a as unknown as Apply<T, DT>;
};

/*
 * Unwraps the existential type `$A = exists T, DT. Apply<T, DT>`
 * and sends it to the callback.
 */
export const consumeApply = <A extends $A, R>(
	a: A,
	cont: <T, DT>(a: Apply<T, DT>) => R,
): R => {
	return cont(a);
};
