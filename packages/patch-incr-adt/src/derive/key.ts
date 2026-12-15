import type { AnyTuple } from "@/tuple";
import type { $A, $D, $T, Apply } from "@/types";
import type { DeriveUnionValue, UnionDisc } from "@/union";

/** Different from the `NO_DERIVE` in '@/props' */
export type NO_DERIVE_ = undefined;

/**
 * An instance of `$A` with a derive key.
 * The derive key should be a tuple starting with the class name then
 * all relevant type parameters.
 *
 * Should only be implemented by concrete classes of `$A`.
 * Base classes such as `BaseRecordShaped` and `AMapValue` should not implement
 * to avoid conflict.
 */
export interface HasDeriveKey<DK extends unknown[] = unknown[]> {
	readonly "~deriveKey": DK;
}

declare module "@/types/algebra" {
	export interface Apply<T, DT> {
		readonly "~deriveKey"?: unknown;
	}
}

declare module "@/constant" {
	export interface AConstant<T, D> {
		readonly "~deriveKey": ["AConstant", T, D];
	}
}

declare module "@/atomic" {
	export interface AAtomic<T> {
		readonly "~deriveKey": ["AAtomic", T];
	}
}

declare module "@/record" {
	export interface ARecord<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		readonly "~deriveKey": ["ARecord", Map, Key];
	}
}

declare module "@/tuple/tuple" {
	export interface ATuple<Shape extends AnyTuple<$A>> {
		readonly "~deriveKey": ["ATuple", Shape];
	}
}

declare module "@/union" {
	export interface AUnion<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
		D extends UnionDisc<DeriveUnionValue<Map, Key>, Key> = UnionDisc<
			DeriveUnionValue<Map, Key>,
			Key
		>,
	> {
		readonly "~deriveKey": ["AUnion", Map, Key, D];
	}
}

declare module "@/union/tagged" {
	export interface ATaggedUnion<
		Shape extends Record<Key, $A>,
		Key extends (string | symbol) & keyof Shape = (string | symbol) &
			keyof Shape,
	> {
		readonly "~deriveKey": ["ATaggedUnion", Shape, Key];
	}
}

declare module "@/optional" {
	export interface AOptional<A extends $A> {
		readonly "~deriveKey": ["AOptional", A];
	}
}

declare module "@/map" {
	export interface ASingleKey<K extends string | symbol, A extends $A> {
		readonly "~deriveKey": ["AMapValue", K, A];
	}
}

declare module "@/array" {
	export interface AArray<A extends $A> {
		readonly "~deriveKey": ["AArray", A];
	}
}

declare module "@/array/stack" {
	export interface AArrayStack<A extends Apply<T, DT>, T = $T<A>, DT = $D<A>> {
		readonly "~deriveKey": ["AArrayStack", A];
	}
}
