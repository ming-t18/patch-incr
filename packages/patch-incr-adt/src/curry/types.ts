import { type AEither, either, getTypes, introLeft } from "either";
import { constant, distrEither, FEither, identity, introRight } from "funcs";
import { composeA } from "funcs/compose/general";
import { Pair } from "modules";
import { type APair, pair } from "pair";
import type { $A, IF, IF1, IFA, IFR } from "types";
import { type AAtomic, atomic } from "@/atomic";

type _Test2 = `(${keyof $A})`;

const _pair: APair<$A, $A> = pair(atomic<string>(), atomic<null>());

const _test = <A extends $A, R extends $A>(fn: IFR<A, A, R>): IF<A, A> => {
	return fn;
};

type _Test1 = Readonly<APair<$A, $A>>;

export type ACurryCtx<
	A extends $A,
	B extends $A,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
> = APair<AAtomic<FC>, C>;

/**
 * Type for the runtime representation of a callable incremental function
 * `F : IF<A, B>` holding a context of type `C`. The evaluation of `ACurry`,
 * is incremental over the changes in `C`.
 *
 * - In the left case, the uncurried function `F : IF<A, B>` is represented.
 *
 * - In the right case, there is a pair `APair<AAtomic<FC>, C>` representing
 *   a curried function with the second argument `C` pre-applied.
 *
 *    - The first element of the pair is the uncurried function `FC : IF<APair<A, C>, B>`.
 *    - The second element holds `C`, the pre-applied argument (also called the context).
 *
 * @param A The input type
 * @param B The output type
 * @param F The type of the non-curried function `IF<A, B>`. Can be a subtype like `IFA<A, B>`.
 * @param C The context type of the curried function
 * @param FC The type of the curried function `IF<APair<A, C>, B>`. Can be a subtype like `IFA<APair<A, C>, B>`.
 */
export type ACurry<
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
> = AEither<AAtomic<F>, ACurryCtx<A, B, C, FC>>;

/** Constructs a curry type. */
export const curry = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	c: C,
): ACurry<A, B, F, C, FC> => either(atomic(), pair(atomic(), c));

export const getCurryCtx = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	ct: ACurry<A, B, F, C, FC>,
): C => ct.shape.right.shape[1];

/**
 * Given an `IF<A, B>`, creates a constant function (`IFA`) returning its
 * corresponding `ACurry<A, B>`.
 */
export const introConstF = <
	Input extends $A,
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	input: Input,
	ct: ACurry<A, B, F, C, FC>,
	func: F,
): IFA<Input, ACurry<A, B, F, C, FC>> =>
	composeA(constant(input, atomic<F>(), func), introLeft(ct));

/** Returns an `IFA` that introduces `ACurry<A, B>` given `IF<A, B>`. */
export const introF = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	ct: ACurry<A, B, F, C, FC>,
): IFA<AAtomic<F>, ACurry<A, B, F, C, FC>> => introLeft(ct);

/**
 * Given an existing uncurried function `IF<APair<A, C>, B>`,
 * returns an `IFA` that introduces `ACurry<A, B>` based on the context
 * value `C`.
 *
 * ## Incrementality
 * Is incremental only over the internal changes of `C`.
 * Is not incremental over changes in function-types `F` or `FC`.
 * Is not incremental over the changes in union cases.
 */
export const introCurry = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	ct: ACurry<A, B, F, C, FC>,
	func: FC,
): IFA<C, ACurry<A, B, F, C, FC>> => {
	const c = getCurryCtx(ct);
	const lhs = Pair.forkA(c)(constant(c, atomic<FC>(), func), identity<C>(c));
	return composeA(lhs, introRight(ct));
};

/**
 * Given a pair of `APCurryCtx<...>`,
 * returns an `IFA` that introduces `ACurry<A, B>` based on the pair.
 */
export const introCurryPair = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	c: C,
): IFA<ACurryCtx<A, B, C, FC>, ACurry<A, B, F, C, FC>> => introRight(curry(c));

/**
 * Constructs an `IF` that evaluates a curry given the pair `APair<ACurry<A, B>, A>`
 * returning `B`.
 */
export const evalCurry = <
	A extends $A,
	B extends $A,
	F extends IF<A, B> = IF<A, B>,
	C extends $A = $A,
	FC extends IF<APair<A, C>, B> = IF<APair<A, C>, B>,
>(
	_ct: ACurry<A, B, F, C, FC>,
): IF<APair<ACurry<A, B, F, C, FC>, A>, B> => {
	throw new Error();
};

const evalA = <A extends $A, B extends $A>(
	_pair: APair<AAtomic<IFA<A, B>>, A>,
): IFA<APair<AAtomic<IFA<A, B>>, A>, B> => {
	throw new Error();
};

/**
 * Like `evalCurry`, except only operates on `IFA`.
 */
export const evalCurryA = <A extends $A, B extends $A, C extends $A = $A>(
	ct: ACurry<A, B, IFA<A, B>, C, IFA<APair<A, C>, B>>,
	a: A,
): IFA<APair<ACurry<A, B, IFA<A, B>, C, IFA<APair<A, C>, B>>, A>, B> => {
	const _f = getTypes(ct)[0];
	const [f1, c] = getTypes(ct)[1].shape;
	const d = distrEither(...getTypes(ct), a).fwd;
	const fe = new FEither(d.output);
	const left = getTypes(d.output)[0];
	return composeA(
		d,
		fe.elimA<B>(
			evalA(left),
			// [[f, c], a] -> [f, [a, c]]
			composeA(
				Pair.abc_acb(pair(pair(f1, c), a)),
				evalA<APair<A, C>, B>(pair(f1, pair(a, c))),
			),
		),
	);
};

/**
 *  Like `evalCury`, except only operates on `IFA<...> | IF1<...>`.
 */
export const evalCurry1 = <
	A extends $A,
	B extends $A,
	F extends IFA<A, B> | IF1<A, B> = IFA<A, B> | IF1<A, B>,
	C extends $A = $A,
	FC extends IFA<APair<A, C>, B> | IF1<APair<A, C>, B> =
		| IFA<APair<A, C>, B>
		| IF1<APair<A, C>, B>,
>(
	_curry: ACurry<A, B, F, C, FC>,
): IF1<APair<ACurry<A, B, F, C, FC>, A>, B> => {
	throw new Error();
};

/**
 * Like `evalCury`, except only operates on `IFR<...>`.
 * The residual of the evaluator `IFR` has residual of type
 * `AEither<R1, R2>`.
 */
export const evalCurryR = <
	A extends $A,
	B extends $A,
	R1 extends $A,
	C extends $A = $A,
	R2 extends $A = $A,
>(
	_curry: ACurry<A, B, IFR<A, B, R1>, C, IFR<APair<A, C>, B, R2>>,
): IFR<
	APair<ACurry<A, B, IFR<A, B, R1>, C, IFR<APair<A, C>, B, R2>>, A>,
	B,
	AEither<R1, R2>
> => {
	throw new Error();
};
