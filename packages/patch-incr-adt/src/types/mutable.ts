import type { AnyTuple } from "tuple";
import type { $A, $T } from "./algebra";

/**
 * Infers the deep mutable type of `A : $A`. An instance of `$A` has a deep mutable
 * type if its `['~mut']` is defined. Otherwise the result defaults to `$T<A>`.
 */
export type $Mut<A extends $A> = A extends { "~mut": infer TMut }
	? TMut
	: $T<A>;

export type DeriveTupleMut<Shape extends AnyTuple<$A>> = Shape extends []
	? []
	: Shape extends [infer X extends $A, ...infer Xs extends AnyTuple<$A>]
		? [$Mut<X>, ...DeriveTupleMut<Xs>]
		: never;

declare module "@/record" {
	export interface ARecord<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		readonly "~mut": { [key in Key]: $Mut<Map[Key]> };
	}
}

declare module "@/tuple/tuple" {
	export interface ATuple<Shape extends AnyTuple<$A>> {
		readonly "~mut": DeriveTupleMut<Shape>;
	}
}

declare module "@/union" {
	export interface AUnion<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		readonly "~mut": { [k in Key]: $Mut<Map[k]> }[Key];
	}
}

declare module "@/array" {
	export interface AArray<A extends $A> {
		readonly "~mut": $Mut<A>[];
	}
}
