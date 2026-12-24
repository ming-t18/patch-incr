import type { $A, $T, IFA } from "types";
import { makeIFA, REEVAL } from "./helpers";

/**
 * "Computed Conditional"
 */
export const ccondA =
	<A extends $A, D extends WeakKey>(input: A, getDisc: (input: $T<A>) => D) =>
	<R extends $A>(
		output: R,
		getIF: <D1 extends D>(inputValue: $T<A>, disc: D1) => IFA<A, R>,
	): IFA<A, R> => {
		const cache = new WeakMap<D, IFA<A, R>>();
		const getIFCached = (x: $T<A>): IFA<A, R> => {
			const d = getDisc(x);
			if (cache.has(d)) {
				return cache.get(d) as IFA<A, R>;
			}
			const y = getIF(x, d);
			cache.set(d, y);
			return y;
		};

		return makeIFA(input, output, {
			evaluate: (x) => {
				getIFCached(x).evaluate(x);
			},
			forward: (x, dx) => {
				const x1 = input.apply(x, dx);
				if (getDisc(x1) !== x) {
					return REEVAL;
				}
				return getIFCached(x).forward(x, dx);
			},
		});
	};
