import { makeIFA } from "@/funcs/helpers";
import { type APair, pair } from "@/pair";
import type { ReshapeAtKey } from "@/path/reshapeUtils";
import { type AnyTuple, type ATuple, type KeyOfTuple, tuple } from "@/tuple";
import type { $A, $T } from "@/types";
import type { IIsoA } from "@/types/func/iso";
import type { AIgnored } from "@/unit";

export const tupleToProductIso =
	<Shape extends AnyTuple<$A>>(input: ATuple<Shape>) =>
	<K extends KeyOfTuple<Shape>>(
		key: K,
	): IIsoA<
		ATuple<Shape>,
		APair<Shape[K], ReshapeAtKey<ATuple<Shape>, K, AIgnored>>
	> => {
		const focus = input.shape[key] as Shape[K];
		const shape1: AnyTuple<$A> = [...input.shape];
		// @ts-expect-error Assign can't be checked
		shape1[key] = ignored();
		const output = pair(
			focus,
			tuple(shape1) as ReshapeAtKey<ATuple<Shape>, K, AIgnored>,
		);
		const fwd = makeIFA(input, output, {
			evaluate: (x) =>
				[
					// @ts-expect-error Can't be checked
					x[key] as $T<Shape[K]>,
					x as never,
				] as const,
			forward: (_, dx) => {
				if (key in dx && !focus.isEmpty(dx[key])) {
					const dx1 = [...dx];
					// @ts-expect-error Can't be checked
					dx1[key] = focus.empty;
					// @ts-expect-error Can't be checked
					return [dx[key], dx1] as never;
				}
				// @ts-expect-error Can't be checked
				return [dx[key], dx] as const as never;
			},
		});
		const inv = makeIFA(output, input, {
			evaluate: ([x, r]) => ({ ...r, [key]: x }) as never,
			// @ts-expect-error Can't be checked
			forward: (_, [df, dr]) => {
				// @ts-expect-error Can't be checked
				const dr1 = [...dr];
				// @ts-expect-error Can't be checked
				dr1[key] = df;
				return dr1;
			},
		});
		return { fwd, inv };
	};
