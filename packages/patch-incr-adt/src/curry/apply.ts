import { type AAtomic, atomic } from "@/atomic";
import { type AEither, either } from "@/either";
import { compose, FEither, getOutput, identity } from "@/funcs";
import { composer } from "@/funcs/compose/chain";
import { makeIFA, REEVAL } from "@/funcs/helpers";
import { Either, Pair } from "@/modules";
import { type APair, pair } from "@/pair";
import { isReplaceOnly } from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	type IF,
	type IFA,
	type IFK,
	IFKind,
} from "@/types";
import { UnionCaseError } from "@/union";
import {
	APartialApp,
	consumePartialApp,
	type ParamChange,
	type TPartialApp,
	wrapPartialApp,
} from "./partialApp";

/**
 * A higher-order function.
 *
 * Category theory: An exponential object `B^A` that preseves incrementality
 * in the partial-application.
 *
 * Shorthand notation: `A L-> B` for `AFunc` (instead of `A -> B` for `IF`)
 */
export type AFunc<
	A extends $A,
	B extends $A,
	K extends IFKind = IFKind,
> = AEither<AAtomic<IFK<K, A, B>>, APartialApp<A, B, K>>;

export type AFuncA<A extends $A, B extends $A> = AFunc<A, B, IFKind.IFA>;

export const func = <A extends $A, B extends $A, K extends IFKind = IFKind>(
	input: A,
	output: B,
	_kind?: K,
): AFunc<A, B, K> => either(atomic(), new APartialApp(input, output));

export const getFunc = <A extends $A, B extends $A, K extends IFKind = IFKind>(
	func: AFunc<A, B, K>,
): [A, B] => [func.shape.right.input, func.shape.right.output];

export const fromIF = <A extends $A, B extends $A, K extends IFKind = IFKind>(
	funcType: AFunc<A, B, K>,
): IFA<AAtomic<IFK<K, A, B>>, AFunc<A, B, K>> =>
	makeIFA(funcType.shape.left, funcType, {
		evaluate: (x) => ({ left: x }),
		forward: (_x, dx) => ({ type: "left", change: dx }),
	});

/**
 * Performs partial application given an `AFunc` and its context.
 * Category theory: The `\lambda` of an exponential object.
 */
export const partialAppIF = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	a: A,
	b: B,
	c: C,
	kind?: K,
): IFA<APair<AAtomic<IFK<K, APair<A, C>, B>>, C>, AFunc<A, B, K>> => {
	const output = func(a, b, kind);
	const input = pair(atomic<IFK<K, APair<A, C>, B>>(), c);
	return makeIFA(input, output, {
		evaluate: ([f, val]) => ({
			// need to introduce existential type
			right: [f satisfies IFK<K, APair<A, C>, B> as never, val],
		}),
		forward: (_x, dPair) => {
			const [dl, dc] = dPair;
			if (dl !== null) {
				return REEVAL;
			}
			return { type: "right", change: { type: c, change: dc } };
		},
	});
};

/**
 * Performs partial application given an `AFunc` and its context.
 * Category theory: The `\lambda` of an exponential object.
 */
export const partialAppFunc = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	funcType: AFunc<APair<A, C>, B, K>,
	kind?: K,
): IFA<APair<AFunc<APair<A, C>, B, K>, C>, AFunc<A, B, K>> => {
	const [pac, b] = getFunc(funcType);
	const {
		shape: [a, c],
	} = pac;
	// input: [[A, C] L-> B, C]
	//      representation for L->
	// input: [{ left: [A, C] -> B } | { right: exists D. [[A, C] -> B, D]}, C]
	//      distr into the either
	// input: { left: [[A, C] -> B, C] } | { right: exists D. [[[A, C] -> B, D], C]}
	// case 1 left:
	//   input: [[A, C] -> B, C]
	//      intro case right
	//   output: { right: [[A, C] -> B, C] }
	// case 2 right:
	//   input: [exists D. [[[A, C], D] -> B, D], C]
	//      declare variables
	//   [f, d]: [[[A, C], D] -> B, D]
	//      assoc on the input of f: f1 = assoc . f
	//   [f1, d]: [[A, [C, D]] -> B, D]
	//      pair up with c on the right
	//   [f1, ctx]: [[A, [C, D]] -> B, [c, d]]
	//      introduce AFunc (using [C, D] as ctx), introduce right
	// output: { right: [A L-> B, C] }
	const output = func(a, b, kind);
	const _input = pair(funcType, c);

	const case1: IFA<
		APair<(typeof funcType)["shape"]["left"], C>,
		typeof output
	> = partialAppIF(a, b, c, kind);

	const pcdCache: WeakMap<C, WeakMap<$A, APair<C, $A>>> = new WeakMap();
	const makePair = <D extends $A>(c: C, d: D): APair<C, D> => {
		let cache1: WeakMap<$A, APair<C, $A>> | undefined = pcdCache.get(c);
		if (!cache1) {
			cache1 = new WeakMap();
			pcdCache.set(c, cache1);
		}

		if (cache1.has(d)) {
			// @ts-expect-error Casting from $A to D
			return cache1.get(d);
		}

		const res = pair(c, d);
		cache1.set(d, res);
		return res;
	};

	const case2: IFA<
		APair<(typeof funcType)["shape"]["right"], C>,
		typeof output
	> = composer(identity(pair(funcType.shape.right, c)))
		.pipe((t) => {
			return makeIFA(t, output, {
				evaluate: (x) => {
					const [pa0, cv] = x;
					return consumePartialApp(
						pa0,
						<D extends $A>(
							d: D,
							pa1: TPartialApp<APair<A, C>, B, K, D>,
						): $T<typeof output> => {
							const [f, vd] = pa1;
							// TODO `compose` isn't taking IFK into account so a cast is needed
							const f1 = compose(
								Pair.assocRL(pair(a, pair(c, d))),
								f,
							) satisfies IF<APair<A, APair<C, D>>, B> as never as IFK<
								K,
								APair<A, APair<C, D>>,
								B
							>;
							return {
								right: wrapPartialApp([f1, [cv, vd]]),
							};
						},
						kind,
					);
				},
				forward: (x, dx) => {
					const [pad] = x;
					const [dp, dc] = dx;
					if (isReplaceOnly(dp)) {
						return REEVAL;
					}
					return consumePartialApp(
						pad,
						<D extends $A>(d: D, _pa: TPartialApp<APair<A, C>, B, K, D>) => {
							if (dp !== null && dp.type !== d) {
								return REEVAL;
							}
							const pcd: APair<C, D> = makePair(c, d);
							const dd = (dp as ParamChange<D>).change;
							const dp1: ParamChange<APair<C, D>> = {
								type: pcd,
								change: pcd.trim([dc, dd]),
							};
							return { type: "right" as const, change: dp1 };
						},
						kind,
					);
				},
			});
		})
		.build();
	const { left, right } = funcType.shape;
	return composer(Either.distrEither(left, right, c).fwd)
		.pipe((t) => {
			const fe = new FEither(t);
			return fe.elimA(case1, case2);
		})
		.build();
};

export const partialAppFixedFunc = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	f: IFK<K, APair<A, C>, B>,
): IFA<C, AFunc<A, B, K>> => {
	const [a, c] = f.input.shape;
	const b = getOutput(f);
	const input = c;
	const output = func<A, B, K>(a, b);
	return makeIFA(input, output, {
		evaluate: (x) => wrapCurry<A, B, C, K>(f, x),
		forward: (_x, dc) => ({
			type: "right",
			change: output.shape.right.paramChange(c, dc),
		}),
	});
};

export const wrapFunc = <A extends $A, B extends $A, K extends IFKind = IFKind>(
	func: IFK<K, A, B>,
): $T<AFunc<A, B, K>> => ({
	left: func,
});

export const wrapCurry = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	func: IFK<K, APair<A, C>, B>,
	val: $T<C>,
): $T<AFunc<A, B, K>> => ({
	right: wrapPartialApp([func, val], func.kind as K),
});
export const wrapDCurry = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	c: C,
	dc: $D<C>,
): $D<AFunc<A, B, K>> => ({
	type: "right",
	change: {
		type: c,
		change: dc,
	},
});

/**
 * Category theory: The `eval` of an exponential object.
 */
export const applyFuncA = <A extends $A, B extends $A>(
	funcType: AFunc<A, B, IFKind.IFA>,
	a: A,
	output: B,
): IFA<APair<AFunc<A, B, IFKind.IFA>, A>, B> => {
	const input = pair(funcType, a);
	return makeIFA(input, output, {
		evaluate: ([f, x]) => {
			if ("left" in f) {
				return (f.left satisfies IFA<A, B>).evaluate(x);
			}
			return consumePartialApp(
				f.right,
				<C extends $A>(_c: C, p: TPartialApp<A, B, IFKind.IFA, C>): B => {
					const [f1, vc] = p;
					return f1.evaluate([x, vc]);
				},
				IFKind.IFA,
			);
		},
		forward: ([f, x], [df, dx]) => {
			if (isReplaceOnly(df)) {
				return REEVAL;
			}
			if ("left" in f) {
				if (df === null) {
					return (f.left satisfies IFA<A, B>).forward(x, dx);
				}
				if (df.type === "right") {
					return new UnionCaseError("left", "right");
				}
				return REEVAL;
			}
			return consumePartialApp(
				f.right,
				<C extends $A>(
					c: C,
					p: TPartialApp<A, B, IFKind.IFA, C>,
				): $D<B> | REEVAL => {
					const [f1, vc] = p;
					let dc: $D<C> = c.empty;
					if (df !== null) {
						if (df.type === "left") {
							return new UnionCaseError("right", "left");
						}

						const dfi = df.change;
						if (dfi !== null) {
							if (isReplaceOnly(dfi)) {
								return REEVAL;
							}
							const { type: c1, change: dc1 } = dfi;
							if (c1 !== c) {
								throw new UnionCaseError("<context type>", "context type");
							}
							dc = dc1;
						}
					}
					return f1.forward([x, vc], [dx, dc]);
				},
				IFKind.IFA,
			);
		},
	});
};
