import { mapShape } from "@/helpers/shape";
import { type ASingleKey, singleKey } from "@/map";
import { AForwarding } from "@/map/forward";
import type { $A, $D, $T, Apply } from "@/types";
import { type AUnion, type UnionChangeEntry, union } from "@/union";

export type DeriveTaggedUnionValue<
	Shape extends Record<Key, $A>,
	Key extends (string | symbol) & keyof Shape = (string | symbol) & keyof Shape,
> = $T<AUnion<{ [k in Key]: ASingleKey<k, Shape[k]> }, Key>>;

export type DeriveTaggedUnionChange<
	Shape extends Record<Key, $A>,
	Key extends (string | symbol) & keyof Shape = (string | symbol) & keyof Shape,
> = $D<AUnion<{ [k in Key]: ASingleKey<k, Shape[k]> }, Key>>;

export type TaggedUnionDisc<
	Shape extends Record<Key, $A>,
	Key extends (string | symbol) & keyof Shape = (string | symbol) & keyof Shape,
> = (value: DeriveTaggedUnionValue<Shape, Key>) => Key;

const getDisc = <
	Shape extends Record<Key, $A>,
	Key extends (string | symbol) & keyof Shape = (string | symbol) & keyof Shape,
>(
	x: DeriveTaggedUnionValue<Shape, Key>,
): Key =>
	// @ts-expect-error Can't be checked
	Object.keys(x)[0];

/**
 * A tagged union of shape where each value is a record with single key.
 *
 * Unlike `AUnion`, no discrimant function is needed.
 *
 */
export class ATaggedUnion<
		Shape extends Record<Key, $A>,
		Key extends (string | symbol) & keyof Shape = (string | symbol) &
			keyof Shape,
	>
	extends AForwarding<
		AUnion<
			{ [k in Key]: ASingleKey<k, Shape[k]> },
			Key,
			TaggedUnionDisc<Shape, Key>
		>
	>
	implements
		Apply<
			DeriveTaggedUnionValue<Shape, Key>,
			DeriveTaggedUnionChange<Shape, Key>
		>
{
	/** The underlying implementation for the AUnion. */
	readonly union: AUnion<
		{ [k in Key]: ASingleKey<k, Shape[k]> },
		Key,
		TaggedUnionDisc<Shape, Key>
	>;

	constructor(readonly shape: Shape) {
		super(
			union(
				mapShape<Shape, { [k in Key]: ASingleKey<k, Shape[k]> }, Key>(
					(k, v) => singleKey(k, v),
					shape,
				),
				getDisc,
			),
		);
		this.union = this._underlying;
	}

	fromChangeCase<K extends Key>(
		key: K,
		change: $D<Shape[K]>,
	): UnionChangeEntry<K, $D<Shape[K]>> {
		return { type: key, change };
	}
}

export const taggedUnion = <
	Shape extends Record<Key, $A>,
	Key extends (string | symbol) & keyof Shape = (string | symbol) & keyof Shape,
>(
	shape: Shape,
): ATaggedUnion<Shape, Key> => new ATaggedUnion(shape);
