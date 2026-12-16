import type { AnyTuple, KeyOfTuple } from "tuple";
import type { $A } from "@/types";
import type { HasDeriveKey } from "./key";

export declare const KInner: unique symbol;
export declare type KInner = typeof KInner;

export type KeyType = string | typeof KInner;
export type ShapeType<K extends KeyType> = Record<K, $A>;

export interface Shaped<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape,
> {
	readonly kind?: "union" | "product";
	readonly shape: Shape;
	readonly key: Key;
	readonly cannotReshape?: boolean;
}

export interface InnerShaped<T extends $A> {
	readonly inner: T;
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

export interface ShapedRegistry1<T0> {
	AArray: { inner: T0 };
	AArrayStack: { inner: T0 };
	AOptional: { inner: T0 };
	// Base class, shouldn't be there
	// AForwarding: { inner: T0 };
	ATuple: T0 extends AnyTuple ? { shape: T0; key: KeyOfTuple<T0> } : never;
}

export interface ShapedRegistry2<T0, T1> {
	ARecord: { shape: T0; key: T1 };
	ATaggedUnion: { shape: T0; key: T1 };
}

export interface ShapedRegistry3<T0, T1, T2> {
	// T2 is the discrimant type
	AUnion: { kind: "union"; shape: T0; key: T1; disc: T2; cannotReshape: true };
}
