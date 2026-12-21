import type { AnyTuple, KeyOfTuple } from "tuple";
import type { $A } from "@/types";
import type { HasDeriveKey } from "./key";

export declare const KInner: unique symbol;
export declare type KInner = typeof KInner;

export type KeyType = string | typeof KInner;
export type ShapeType<K extends KeyType> = Record<K, $A>;

export interface BaseShaped {
	/**
	 * For a shaped type, determines if the parts are joined by a union or a product.
	 * For a inner-type, the additional option "direct" exists to determine if the type is
	 * merely a wrapper.
	 * Affects how optics are derived.
	 * - product: `T <-> A * R`
	 * - union: `T <-> R + A`
	 * - direct: `T <-> A` (or `T <-> A + 0, T <-> 1 * A`)
	 */
	readonly kind: "product" | "union" | "direct";
	/** Determines if a type cannot be trivially shaped. */
	readonly cannotReshape?: boolean;
	/**
	 * Determines if an index is required to access the value.
	 * The subtype of `$A` for its index type.
	 */
	readonly indexType?: unknown;
}

/**
 * `Shaped<Shaped, Key>` denotes an incremental type has a shape (record/tuple)
 * with a particular key type.
 *
 * Used for:
 *  - Access by path
 *  - Optics derivation
 */
export interface Shaped<Shape, Key> extends BaseShaped {
	readonly shape: Shape;
	readonly key: Key;
}

/** `InnerShaped<AInner>` */
export interface InnerShaped<AInner> extends BaseShaped {
	readonly kind: "product" | "union" | "direct";
	readonly inner: AInner;
}

export type DeriveShaped<T extends $A, TFail = never> =
	T extends HasDeriveKey<infer DK>
		? DK extends [infer K extends keyof ShapedRegistry1<never>, infer T0]
			? ShapedRegistry1<T0>[K]
			: DK extends [
						infer K extends keyof ShapedRegistry2<never, never>,
						infer T0,
						infer T1,
					]
				? ShapedRegistry2<T0, T1>[K]
				: DK extends [
							infer K extends keyof ShapedRegistry3<never, never, never>,
							infer T0,
							infer T1,
							infer T2,
						]
					? ShapedRegistry3<T0, T1, T2>[K]
					: TFail
		: TFail;

export type DeriveShape<T extends $A, TFail = never> =
	DeriveShaped<T> extends { shape: infer S } ? S : TFail;

export type DeriveKey<T extends $A, TFail = never> =
	DeriveShaped<T> extends never
		? TFail
		: DeriveShaped<T> extends { key: infer K }
			? K
			: DeriveShaped<T> extends { inner: infer _ extends $A }
				? KInner
				: TFail;

export type KeyOfShape<S extends object> = S extends AnyTuple
	? KeyOfTuple<S>
	: keyof S & KeyType;

export type GetHelper<
	S,
	Keys extends KeyType,
	K extends KeyType,
	TFail = never,
> = K extends Keys
	? S extends Record<K, infer V extends $A>
		? V
		: TFail
	: TFail;

export type DeriveGet<T extends $A, K extends KeyType, TFail = never> =
	DeriveShaped<T> extends {
		shape: infer S;
		key: infer Keys extends KeyType;
	}
		? GetHelper<S, Keys, K>
		: DeriveShaped<T> extends { inner: infer I extends $A }
			? I
			: TFail;

/** Additional type constraints (inner : $A, Shaped : Record<...>) are unstated. */
export type ShapedRegistry = Record<
	string,
	Shaped<unknown, unknown> | InnerShaped<unknown>
>;
export interface ShapedRegistry1<T0> extends ShapedRegistry {
	AArray: { kind: "union"; inner: T0 };
	AArrayStack: { kind: "union"; inner: T0 };
	AOptional: { kind: "union"; inner: T0 };
	// Base class, shouldn't be there
	// AForwarding: { inner: T0 };
	ATuple: T0 extends AnyTuple<$A>
		? { kind: "product"; shape: T0; key: KeyOfTuple<T0> }
		: never;
}

export interface ShapedRegistry2<T0, T1> extends ShapedRegistry {
	ARecord: { kind: "product"; shape: T0; key: T1 };
	ATaggedUnion: { kind: "product"; shape: T0; key: T1 };
}

export interface ShapedRegistry3<T0, T1, T2> extends ShapedRegistry {
	// T2 is the discrimant type
	AUnion: { kind: "union"; shape: T0; key: T1; disc: T2; cannotReshape: true };
}
