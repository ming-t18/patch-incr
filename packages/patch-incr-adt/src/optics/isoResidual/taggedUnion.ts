import { type AEither, either } from "either";
import { makeIFA, REEVAL } from "funcs/helpers";
import type { ReshapeAtKey } from "path/reshapeUtils";
import type { $A, $D, $T, IFA } from "types";
import type { IIsoA } from "types/func/iso";
import { type AIgnored, ignored } from "unit";
import type { ATaggedUnion } from "@/union/tagged";

export const taggedUnionToUnionIso =
	<Shape extends Record<Key, $A>, Key extends string & keyof Shape>(
		input: ATaggedUnion<Shape, Key>,
	) =>
	<K extends Key>(
		key: K,
	): IIsoA<
		ATaggedUnion<Shape, Key>,
		AEither<ReshapeAtKey<ATaggedUnion<Shape, Key>, K, AIgnored>, Shape[K]>
	> => {
		type input = ATaggedUnion<Shape, Key>;
		const focus: Shape[K] = input.shape[key];
		// @ts-expect-error can't be checked
		const residual: ReshapeAtKey<input, K, AIgnored> = input.reshape({
			...input.shape,
			[key]: ignored(),
		});
		const output = either(residual, focus);
		const fwd: IFA<input, typeof output> = makeIFA(input, output, {
			evaluate: (x) => (key in x ? { left: x[key] } : { right: x }),
			forward: (x, dx) => {
				if (key in x) {
					if (dx.type === key) {
						return { type: "left", change: dx.change };
					}
				} else {
					return { type: "right", change: dx };
				}
				return REEVAL;
			},
		});
		const inv: IFA<typeof output, input> = makeIFA(output, input, {
			evaluate: (x) =>
				"right" in x
					? ({ [key as K]: x.right } as Record<K, $T<Shape[K]>> as $T<input>)
					: (x.left as never as $T<input>),
			forward: (x, dx) => {
				if ("right" in x) {
					if (dx.type === "right") {
						return { type: key, change: dx.change };
					}
				} else {
					if (dx.type === "left") {
						// Can't be checked properly, requires a cast
						return dx.change as $D<input>;
					}
				}
				return REEVAL;
			},
		});
		return { fwd, inv };
	};
