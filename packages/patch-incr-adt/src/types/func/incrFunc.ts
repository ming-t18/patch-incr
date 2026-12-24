import type { APair } from "@/pair";
import type { $A, $D, $T } from "@/types/algebra";

export interface IFBase<A extends $A, B extends $A> {
	readonly input: A;
	readonly output: B;
}

export type Evaluate<A extends $A, B extends $A> = (x: $T<A>) => $T<B>;
export type Forward<A extends $A, B extends $A> = (
	x: $T<A>,
	dx: $D<A>,
	y: $T<B>,
) => $T<B>;

export enum IFKind {
	IFA = "IFA",
	IF1 = "IF1",
	IFR = "IFR",
}

/**
 * An incremental function from incremental type `A` to `B`
 * with an `evaluate` implementation that can be cheaply re-evalauted.
 * The `forward` implementation typically re-evaluates the `evaluate`
 * rather than receiving it from the caller through the 3rd argument.
 *
 * Classes implementing this interface need to do .bind(this) for `evaluate` and `forward`.
 *
 * @param A The `Apply` for the input type
 * @param B The `Apply` for the output type
 */
export interface IFA<A extends $A, B extends $A> extends IFBase<A, B> {
	readonly kind: IFKind.IFA;
	readonly evaluate: (x: $T<A>) => $T<B>;
	readonly forward: (x: $T<A>, dx: $D<A>) => $D<B>;
}

/**
 * An incremental function from `A` to `B` with a non-trival `evaluate`
 * implementation. The `forward` method receives the result of `evaluate`
 * through the 3rd argument.
 *
 * Classes implementing this interface need to do .bind(this) for `evaluate` and `forward`.
 *
 * @param A The `Apply` for the input type
 * @param B The `Apply` for the output type
 */
export interface IF1<A extends $A, B extends $A> extends IFBase<A, B> {
	readonly kind: IFKind.IF1;
	readonly evaluate: (x: $T<A>) => $T<B>;
	readonly forward: (x: $T<A>, dx: $D<A>, y: $T<B>) => $D<B>;
}

/**
 * An incremental function from `A` to `B` with a residual of `R`
 * as part of the return value. The return value is a pair `[B, R]`
 * where `B` is the return value and `R` is the residual.
 *
 * All fields except `kind` follow the signature of `IF1<A, APair<B, R>>`.
 *
 * Classes implementing this interface need to do .bind(this) for `evaluate` and `forward`.
 */
export interface IFR<A extends $A, B extends $A, R extends $A>
	extends IFBase<A, APair<B, R>> {
	readonly kind: IFKind.IFR;
	readonly evaluate: (x: $T<A>) => Readonly<[$T<B>, $T<R>]>;
	readonly forward: (
		x: $T<A>,
		dx: $D<A>,
		y: Readonly<[$T<B>, $T<R>]>,
	) => $D<APair<B, R>>;
}

/**
 * A type alias for 3 kinds of incremental function.
 * This type is recommended to represent
 * composable `IF`s in general.
 */
export type IF<A extends $A, B extends $A, R extends $A = $A> =
	IFA<A, B> | IF1<A, B> | IFR<A, B, R>;

export type IFOutput<F extends IF<$A, $A>> =
	F extends IFR<infer _A, infer B, infer _R> ? B : F["output"];

/** An `IF` of a paticular kind `K`. */
export type IFK<
	K extends IFKind,
	A extends $A,
	B extends $A,
	R extends $A = $A,
> = K extends IFKind.IFA
	? IFA<A, B>
	: K extends IFKind.IF1
		? IF1<A, B>
		: K extends IFKind.IFR
			? IFR<A, B, R>
			: IFKind extends K
				? IF<A, B, R>
				: IF<A, B, R> & { kind: K };

export type _CombineCaseIFR<_K2 extends IFKind> = IFKind.IFR;
export type _CombineCaseIF1<K2 extends IFKind> = K2 extends IFKind.IFR
	? IFKind.IFR
	: K2 extends IFKind.IF1
		? IFKind.IF1
		: IFKind extends K2
			? IFKind
			: K2;
export type _CombineCaseIFA<K2 extends IFKind> = K2 extends IFKind.IFA
	? IFKind.IFA
	: IFKind extends K2
		? IFKind
		: K2;

export type CombineIFKindMatrix = {
	[IFKind.IFR]: {
		[IFKind.IFR]: IFKind.IFR;
		[IFKind.IF1]: IFKind.IFR;
		[IFKind.IFA]: IFKind.IFR;
	};
	[IFKind.IF1]: {
		[IFKind.IFR]: IFKind.IFR;
		[IFKind.IF1]: IFKind.IF1;
		[IFKind.IFA]: IFKind.IF1;
	};
	[IFKind.IFA]: {
		[IFKind.IFR]: IFKind.IFR;
		[IFKind.IF1]: IFKind.IF1;
		[IFKind.IFA]: IFKind.IFA;
	};
};

/**
 * Describes the resulting `IFKind` of `Pair.firstSecond(first, second)`
 * and `Either.leftRight(left, right)` given the IFKind of the two functions.
 */
export type CombineIFKind<
	K1 extends IFKind,
	K2 extends IFKind,
> = CombineIFKindMatrix[K1][K2];
