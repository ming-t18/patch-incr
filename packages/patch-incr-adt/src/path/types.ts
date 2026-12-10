/** biome-ignore-all lint/suspicious/noExplicitAny: Need type constraints containing `any` */
import type { AnyTuple, ATuple, KeyOfTuple } from "tuple";
import type { $A } from "types";
import type { Defined } from "types/algebra";
import type { ARecord } from "@/record";

export declare const KInner: unique symbol;
export declare type KInner = typeof KInner;

/**
 * A registry for subtypes of `$A` with a shape and can be reshaped.
 * This uses an approach that encoded a higher-kinded type `F<S, K>`
 * with 2 type parameters where `F` must be a string (cannot contain extra parameters).
 *
 * `AUnion` cannot be reshaped due to the function.
 */
export interface WithShapeRegistry<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
> {
	ARecord: ARecord<Shape, Key>;
	ATuple: Shape extends AnyTuple<$A> ? ATuple<Shape> : never;
}

export type WithShapeURI = keyof WithShapeRegistry<any, any>;
export interface AKeyed<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape,
> {
	readonly URI?: WithShapeURI;
	readonly shape: Shape;
	readonly key: Key;
}

export interface AHasInner<AInner extends $A = $A> {
	readonly inner: AInner;
}

export interface AShaped<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape,
> {
	readonly "~keyed"?: AKeyed<Shape, Key>;
}
export interface AShapedWithURI {
	readonly "~keyed"?: {
		readonly URI: WithShapeURI;
	};
}

export type AnyAKeyed = AKeyed<any, any>;
export type AnyAShaped = AShaped<any, any>;

export type GetKeyed<A extends AnyAShaped> = Defined<A["~keyed"]>;
export type $Key<A extends AHasInner | AnyAShaped> = A extends AnyAShaped
	? Defined<A["~keyed"]>["key"]
	: KInner;
export type $Get<
	A extends AHasInner | AnyAShaped,
	K extends $Key<A>,
> = A extends AnyAShaped
	? Defined<A["~keyed"]>["shape"][K]
	: A extends AHasInner
		? A["inner"]
		: never;

export type $Paths<T extends $A> = T extends AnyAShaped
	? { [k in $Key<T>]: [k, ...$Paths<$Get<T, k>>] }[$Key<T>]
	: T extends AHasInner
		? [KInner, ...$Paths<$Get<T, KInner & $Key<T>>>]
		: [];

export type WithShape<
	A extends AnyAShaped & AShapedWithURI,
	S1 extends Record<K1, $A>,
	K1 extends keyof S1 = keyof S1,
> = WithShapeRegistry<S1, K1>[GetKeyed<A>["URI"]];

declare module "@/record" {
	export interface ARecord<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> extends AShaped<Map, Key> {
		readonly "~keyed"?: {
			readonly URI: "ARecord";
			readonly shape: Map;
			readonly key: Key;
		};
	}
}

declare module "@/tuple/tuple" {
	export interface ATuple<Shape extends AnyTuple<$A>> {
		readonly "~keyed"?: {
			readonly URI: "ATuple";
			readonly shape: Shape;
			readonly key: KeyOfTuple<Shape>;
		};
	}
}

declare module "@/union" {
	export interface AUnion<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> extends AShaped<Map, Key> {
		// Cnanot be reshaped.
		readonly "~keyed"?: {
			readonly shape: Map;
			readonly key: Key;
		};
	}
}
