import { makeIFA } from "funcs/helpers";
import type { ASingleKey } from "@/map";
import type { $A } from "@/types";
import type { IIsoA } from "@/types/func/iso";

export const singleKeyToDirectIso = <K extends string | symbol, A extends $A>(
	input: ASingleKey<K, A>,
): IIsoA<ASingleKey<K, A>, A> => {
	const key: K = input.key;
	const fwd = makeIFA(input, input.inner, {
		evaluate: (x) => ({ [key]: x }),
		forward: (_, dx) => dx,
	});
	const inv = makeIFA(input.inner, input, {
		evaluate: (x) => x.key,
		forward: (_, dx) => dx,
	});
	return {
		fwd,
		inv,
	};
};
