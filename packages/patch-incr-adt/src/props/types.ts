import type { Arbitrary as Arb } from "fast-check";
import type { IsNoDerive, NO_DERIVE, RecBrand } from "types/utils";
import type { DeriveRecordValue } from "@/record/types";
import type { AnyTuple, DeriveTupleValue, KeyOfTuple } from "@/tuple";
import type { $A, $D, $T, Apply } from "@/types/algebra";

export type { Arbitrary as Arb } from "fast-check";

export interface ArbChangeConfig<T> {
	readonly value?: T;
	readonly droWeight?: number;
	readonly nullWeight?: number;
	readonly depth: number;
}

export interface ArbApply<A extends Apply<T, DT>, T = $T<A>, DT = $D<A>> {
	readonly arbValue: (depth: number) => Arb<T>;
	readonly arbChange: (opts: ArbChangeConfig<T>) => Arb<DT>;
}

export interface HasArbApply<T, DT> extends Apply<T, DT> {
	getArbApply: () => ArbApply<this>;
}

export type {
	OmitRecursive,
	RECURSIVE,
	RecBrand,
	RecBrandCond,
} from "@/types/utils";

// biome-ignore lint/suspicious/noExplicitAny: intentional
export type AnyHasArbApply = HasArbApply<any, any>;

export type ImplsGetArbApply<T> = T extends RecBrand
	? true
	: T extends AnyHasArbApply
		? [IsNoDerive<T["getArbApply"]>] extends [false]
			? true
			: false
		: false;

export type ArbRecordValueFromRecordArb<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
> = {
	readonly [k in Key]: Arb<$T<Shape[k]>>;
};

export type ArbProdChangeFromRecordArb<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
> = {
	readonly [k in Key]: Arb<$D<Shape[k]>>;
};

declare module "@/types/algebra" {
	// The `interface` keyword augments the `class`
	export interface Apply<T, DT> {
		getArbApply?: (() => ArbApply<this>) | undefined;
	}
}

declare module "@/constant" {
	export interface AConstant<T, D> {
		getArbApply: () => ArbApply<this>;
	}
}

export interface HasAtomicGen<T> {
	readonly gen: Arb<T>;
}

declare module "@/atomic" {
	export interface AAtomic<T> {
		/** Used by `arbValue`/`arbChange`. Must be defined or else they throw. */
		readonly gen?: Arb<T> | null | undefined;
		getArbApply: this extends HasAtomicGen<T>
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

export interface HasArbProductRecord<
	Shape extends Record<Key, AnyHasArbApply>,
	Key extends keyof Shape = keyof Shape,
> {
	arbProductRecord: () => Arb<DeriveRecordValue<Shape, Key>>;
}

export type AllHasArbApply<
	Shape extends Record<Key, unknown>,
	Key extends keyof Shape = keyof Shape,
> = {
	[k in Key]: [Shape[k]] extends [RecBrand]
		? true
		: [IsNoDerive<Shape[k]>] extends [true]
			? false
			: [ImplsGetArbApply<Shape[k]>] extends [true]
				? true
				: false;
}[Key] extends true
	? true
	: false;

declare module "@/product/object" {
	export interface BaseProductShaped<
		Prod,
		Shape extends Record<Key, $A>,
		Key extends keyof Shape = keyof Shape,
	> {
		/**
		 * Generator for the record's parts.
		 * Used by `arbValue`/`arbChange`. Must be defined or else they throw.
		 */
		arbProductRecord?:
			| ((depth: number) => Arb<DeriveRecordValue<Shape, Key>>)
			| undefined;

		getArbApply: [
			AllHasArbApply<Shape, Key>,
			this["arbProductRecord"],
		] extends [true, (_d: number) => infer _T]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

export interface HasArbProductTuple<
	Shape extends AnyTuple<AnyHasArbApply> = AnyTuple<AnyHasArbApply>,
> {
	arbProductTuple: () => Arb<DeriveTupleValue<Shape>>;
}

declare module "@/product/tuple" {
	export interface BaseProductShapedTuple<Prod, Shape extends AnyTuple<$A>> {
		/**
		 * Generator for the tuple's parts.
		 * Used by `arbValue`/`arbChange`. Must be defined or else they throw.
		 */
		arbProductTuple?:
			| ((depth: number) => Arb<DeriveTupleValue<Shape>>)
			| unknown;

		getArbApply: [AllHasArbApply<Shape, KeyOfTuple<Shape>>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

declare module "@/record" {
	export interface ARecord<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		arbProductRecord: [AllHasArbApply<Map, Key>] extends [true]
			? (depth: number) => Arb<DeriveRecordValue<Map, Key>>
			: NO_DERIVE;
	}
}

declare module "@/tuple/tuple" {
	export interface ATuple<Shape extends AnyTuple<$A>> {
		arbProductTuple: [AllHasArbApply<Shape, KeyOfTuple<Shape>>] extends [true]
			? () => Arb<DeriveTupleValue<Shape>>
			: NO_DERIVE;
	}
}

declare module "@/union" {
	export interface AUnion<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		getArbApply: [AllHasArbApply<Map, Key>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

declare module "@/optional" {
	export interface AOptional<A extends Apply<T, DT>, T = $T<A>, DT = $D<A>> {
		getArbApply: [ImplsGetArbApply<A>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

declare module "@/map" {
	export interface AMapValue<
		A extends Apply<T0, DT0>,
		T,
		T0 = $T<A>,
		DT0 = $D<A>,
	> {
		getArbApply: [ImplsGetArbApply<A>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}
declare module "@/map/forward" {
	export interface AForwarding<AInner extends $A> {
		getArbApply: [ImplsGetArbApply<AInner>] extends [true]
			? () => ArbApply<AInner>
			: NO_DERIVE;
	}
}

declare module "@/array" {
	export interface AArray<A extends $A> {
		getArbApply: [ImplsGetArbApply<A>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}

declare module "@/array/stack" {
	export interface AArrayStack<A extends Apply<T, DT>, T = $T<A>, DT = $D<A>> {
		getArbApply: [ImplsGetArbApply<A>] extends [true]
			? () => ArbApply<this>
			: NO_DERIVE;
	}
}
