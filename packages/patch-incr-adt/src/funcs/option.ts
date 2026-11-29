import { Option } from "@/modules";
import { type AOption, option } from "@/option";
import type { $A, $T } from "@/types";
import type { IFA } from "@/types/func";
import type { AUnion, DeriveUnionDisc } from "@/union";
import {
	type AUnionAssign,
	assign,
	type DeriveUnionAssignDisc,
} from "@/union/utils";
import { makeIFA, REEVAL } from "./helpers";
import { FUnion } from "./union";

declare module "./union" {
	interface FUnion<
		Shape extends Record<Key, $A>,
		Key extends keyof Shape = keyof Shape,
		D extends DeriveUnionDisc<Shape, Key> = DeriveUnionDisc<Shape, Key>,
	> {
		preview<K extends Key>(
			key: K,
		): IFA<AUnion<Shape, Key, D>, AOption<Shape[K]>>;
		mapKeyA<
			K extends Key,
			B extends $A,
			D1 extends (value: $T<AUnionAssign<Shape, K, B, Key, D>>) => Key = (
				value: $T<AUnionAssign<Shape, K, B, Key, D>>,
			) => Key,
		>(
			key: K,
			func: IFA<Shape[K], B>,
			newGetDiscrimant: D1,
		): IFA<AUnion<Shape, Key, D>, AUnionAssign<Shape, K, B, Key, D1>>;
	}
}

FUnion.prototype.preview = function <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape,
	K extends Key,
>(
	this: FUnion<Shape, Key>,
	key: K,
): IFA<AUnion<Shape, Key>, AOption<Shape[K]>> {
	const { shape, keys } = this.union;
	const val: Shape[K] = shape[key];
	const output = option(val);
	const funcs = {} as { [key1 in Key]: IFA<Shape[key1], AOption<Shape[K]>> };
	for (const key1 of keys) {
		if (key1 === key) {
			funcs[key] = Option.introSome(val);
		} else {
			funcs[key] = Option.constNone(val, val);
		}
	}
	return this.elimA<AOption<Shape[K]>>(output, funcs);
};

FUnion.prototype.mapKeyA = function <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape,
	K extends Key,
	B extends $A,
	D extends DeriveUnionDisc<Shape, Key>,
	D1 extends DeriveUnionAssignDisc<Shape, K, B, Key> = DeriveUnionAssignDisc<
		Shape,
		K,
		B,
		Key
	>,
>(
	this: FUnion<Shape, Key, D>,
	key: K,
	func: IFA<Shape[K], B>,
	newGetDiscrimant: D1,
): IFA<AUnion<Shape, Key, D>, AUnionAssign<Shape, K, B, Key, D1>> {
	const input = this.union;
	const output: AUnionAssign<Shape, K, B, Key, D1> = assign(
		input,
		key,
		func.output,
		newGetDiscrimant,
	);
	return makeIFA(input, output, {
		evaluate: (x): $T<typeof output> => {
			if (input.getDiscrimant(x) === key) {
				return func.evaluate(x) satisfies $T<B>;
			}
			return x;
		},
		forward: (x, dx) => {
			const disc1 = input.getDiscrimant(x);
			const disc2 = dx.type;
			if (disc1 === key) {
				if (disc2 !== key) {
					return REEVAL;
				}
				return { type: disc1, change: func.forward(x, dx) };
			}

			if (disc2 === key) {
				return REEVAL;
			}

			// disc1 !== key && disc2 !== key
			return dx;
		},
	});
};
