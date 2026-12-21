import { makeIFA } from "@/funcs/helpers";
import { type APair, pair } from "@/pair";
import type { ReshapeAtKey } from "@/path/reshapeUtils";
import { type ARecord, record } from "@/record";
import type { $A } from "@/types";
import type { IIsoA } from "@/types/func/iso";
import { type AIgnored, ignored } from "@/unit";

export const recordToProductIso =
	<Shape extends Record<Key, $A>, Key extends keyof Shape>(
		input: ARecord<Shape, Key>,
	) =>
	<K extends Key & string>(
		key: K,
	): IIsoA<
		ARecord<Shape, Key>,
		APair<Shape[K], ReshapeAtKey<ARecord<Shape, Key>, K, AIgnored>>
	> => {
		const focus = input.shape[key];
		const output = pair(
			focus,
			record(
				// @ts-expect-error won't type check
				{ ...input.shape, [key]: ignored() },
			) as $A as ReshapeAtKey<ARecord<Shape, Key>, K, AIgnored>,
		);
		const fwd = makeIFA(input, output, {
			evaluate: (x) => [x[key], x as never] as const,
			forward: (_, dx) => {
				if (key in dx && !input.shape[key].isEmpty(dx[key])) {
					const dx1 = { ...dx };
					delete dx1[key];
					return [dx[key], dx1] as never;
				}
				return [dx[key], dx] as const as never;
			},
		});
		const inv = makeIFA(output, input, {
			evaluate: ([x, r]) => ({ ...r, [key]: x }) as never,
			forward: (_, [df, dr]) => {
				return { ...dr, [key]: df };
			},
		});
		return { fwd, inv };
	};
