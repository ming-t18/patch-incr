import { getReplaceOnly, isReplaceOnly, makeReplaceOnly } from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	ApplyError,
	BaseApplyClass,
	type ReplaceOnly,
} from "@/types/algebra";
import type {
	DeriveUnionChange,
	DeriveUnionShapedChange,
	DeriveUnionValue,
	UnionChangeEntry,
} from "./types";

export class UnionCaseError extends ApplyError {
	constructor(
		/** Expected union case */
		readonly case1: string | number | symbol,
		/** Actual union case */
		readonly case2: string | number | symbol,
	) {
		super(
			`invalid union case: expected ${JSON.stringify(case1)}, actual ${JSON.stringify(case2)}.`,
		);
	}
}

export type * from "./tagged";
export type * from "./types";

/** The `getDiscrimant` function of a union type. */
export type UnionDisc<in V, out Key> = (value: V) => Key;

export type DeriveUnionDisc<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
> = UnionDisc<DeriveUnionValue<Shape, Key>, Key>;

/**
 * Represents an untagged union of `T1 | T2 | ...`.
 *
 * The shape of a union is a record `{ key1: T1, key2: T2, ... }`, and
 * the `getDiscrimant` function determines the correct key `Key = key1 | key2 | ...`.
 *
 * The change-type of an `AUnion` is
 * `DRO<...> | { type: key1, change: DT1 } | { type: key2, change: DT2 } | ...`.
 *
 * ## Important notes on the discrimant function
 * The discrimant function is in a separate and optional type parameter `D`.
 * There can be multiple discrimant functions for a given `Map, Key` combination.
 * For example, a discrimant function `(number) -> 'left' | 'right'` can put even
 * numbers to `'left'` and odd numbers to `'right'`, or any other ways of
 * partitioning numbers into two groups.
 *
 * In functions involving `AUnion`, it is recommended to take the type parameter `D`
 * into account while consuming and producing union types to indicate if the discrimant
 * is re-used or if a new discrimant function is created.
 */
export class AUnion<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
	D extends UnionDisc<DeriveUnionValue<Shape, Key>, Key> = UnionDisc<
		DeriveUnionValue<Shape, Key>,
		Key
	>,
> extends BaseApplyClass<
	DeriveUnionValue<Shape, Key>,
	DeriveUnionChange<Shape, Key>,
	null
> {
	declare readonly "~apply": {
		readonly value: DeriveUnionValue<Shape, Key>;
		readonly change: DeriveUnionChange<Shape, Key>;
		readonly empty: null;
		readonly replace: ReplaceOnly<DeriveUnionValue<Shape, Key>>;
		readonly internal: DeriveUnionShapedChange<Shape, Key>;
	};
	readonly $type = "union";

	constructor(
		readonly shape: Shape,
		readonly getDiscrimant: D,
		readonly keys: Key[] = Object.keys(shape) as never[],
	) {
		super(null);
	}

	apply(
		value: DeriveUnionValue<Shape, Key>,
		change: DeriveUnionChange<Shape, Key>,
	): DeriveUnionValue<Shape, Key> {
		if (change === null) {
			return value;
		}
		if (isReplaceOnly(change)) {
			return getReplaceOnly(change);
		}

		const changeDisc: Key = change.type;
		const disc: Key = this.getDiscrimant(value);
		if (disc !== changeDisc) {
			throw new UnionCaseError(disc, changeDisc);
		}

		return this.shape[disc].apply(value, change.change);
	}

	override canApply(
		value: DeriveUnionValue<Shape, Key>,
		change: DeriveUnionChange<Shape, Key>,
	): boolean {
		if (change === null || isReplaceOnly(change)) {
			return true;
		}

		const changeDisc: Key = change.type;
		const disc: Key = this.getDiscrimant(value);
		if (disc !== changeDisc) {
			return false;
		}

		return this.shape[disc].canApply(value, change.change);
	}

	fromReplace(
		value: DeriveUnionValue<Shape, Key>,
	): DeriveUnionChange<Shape, Key> {
		return makeReplaceOnly(value);
	}

	isReplace(
		d: DeriveUnionChange<Shape, Key>,
	): ReplaceOnly<DeriveUnionValue<Shape, Key>> | null {
		if (d === null) {
			return null;
		}
		if (isReplaceOnly(d)) {
			return d;
		}
		return null;
	}

	combine(
		d1: DeriveUnionChange<Shape, Key>,
		d2: DeriveUnionChange<Shape, Key>,
	): DeriveUnionChange<Shape, Key> {
		if (d1 === null) {
			return d2;
		}
		if (d2 === null) {
			return d1;
		}
		if (isReplaceOnly(d2)) {
			return d2;
		}
		if (isReplaceOnly(d1)) {
			return makeReplaceOnly(this.apply(getReplaceOnly(d1), d2));
		}

		const disc1: Key = d1.type;
		const disc2: Key = d2.type;
		if (disc1 !== disc2) {
			throw new UnionCaseError(disc1, disc2);
		}
		return {
			// @ts-expect-error Can't be checked (existential type)
			type: disc1,
			change: this.shape[disc1].combine(d1.change, d2.change),
		};
	}

	override canCombine(
		d1: DeriveUnionChange<Shape, Key>,
		d2: DeriveUnionChange<Shape, Key>,
	): boolean {
		if (d1 === null || d2 === null || isReplaceOnly(d2)) {
			return true;
		}
		if (isReplaceOnly(d1)) {
			return this.canApply(getReplaceOnly(d1), d2);
		}

		const disc1: Key = d1.type;
		const disc2: Key = d2.type;
		if (disc1 !== disc2) {
			return false;
		}
		return this.shape[disc1].canCombine(d1.change, d2.change);
	}

	isEmpty(change: DeriveUnionChange<Shape, Key>): boolean {
		if (change === null) {
			return true;
		}
		if (isReplaceOnly(change)) {
			return false;
		}

		const disc: Key = change.type;
		return this.shape[disc].isEmpty(change.change);
	}

	fromChangeCase<K extends Key>(
		type: K,
		change: $D<Shape[K]>,
	): UnionChangeEntry<K, $D<Shape[K]>> {
		return {
			type,
			change,
		};
	}

	fromReplaceCase<K extends Key>(
		type: K,
		replace: $T<Shape[K]>,
	): UnionChangeEntry<K, $D<Shape[K]>> {
		return {
			type,
			change: this.shape[type].fromReplace(replace),
		};
	}

	override trim(
		change: DeriveUnionChange<Shape, Key>,
	): DeriveUnionChange<Shape, Key> {
		if (change === null || isReplaceOnly(change)) {
			return change;
		}
		const sub = this.shape[change.type];
		const trimmed: $D<Shape[Key]> = sub.trim(change.change);
		return sub.isEmpty(trimmed)
			? null
			: ({
					type: change.type,
					change: trimmed,
				} as typeof change);
	}
}

export const union = <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
	D extends DeriveUnionDisc<Shape, Key> = DeriveUnionDisc<Shape, Key>,
>(
	map: Shape,
	getDiscrimant: D,
): AUnion<Shape, Key, D> => new AUnion(map, getDiscrimant);
