/** biome-ignore-all lint/style/noNonNullAssertion: for indexing arrays */
import { array as A, type AArray, array } from "@/array";
import { type AAtomic, atomic } from "@/atomic";
import {
	atomicFuncA,
	compose,
	compose1R,
	composeR,
	constant,
} from "@/funcs/basic";
import { composer } from "@/funcs/compose/chain";
import { condA } from "@/funcs/condA";
import { makeIF1, makeIFA, makeIFR, REEVAL } from "@/funcs/helpers";
import { Pair } from "@/modules";
import { type APair, pair } from "@/pair";
import { getReplaceOnly, isReplaceOnly } from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	type IF,
	type IF1,
	type IFA,
	IFKind,
	type IFR,
} from "@/types";
import {
	type ApplyEntry,
	type SpliceEntry,
	SpliceTable,
	type SpliceTableEntry,
} from "./splice";

/** Cumulative sum residual type. */
export type ACsum = AArray<AAtomic<number>>;

export class FArray<A extends $A> {
	constructor(
		readonly inner: A,
		readonly array: AArray<A> = A(inner),
	) {}

	static of<A extends $A>(inner: A): FArray<A> {
		return new FArray(inner, A(inner));
	}

	static ofArray<A extends $A>(arr: AArray<A>): FArray<A> {
		return new FArray(arr.inner, arr);
	}

	/**
	 * Scan on a non-incremental function.
	 * The result `r = scan(func, init).evaluate(x)` is defined by
	 * `r[0] = init; r[i] = func(r[i - 1], x[i])`.
	 */
	scan<Acc, AAcc extends AAtomic<Acc>>(
		func: (acc: Acc, value: $T<A>) => Acc,
		init: Acc,
		acc: AAcc,
	): IF1<AArray<A>, AArray<AAcc>> {
		const output = array(acc);
		function evaluateScan(xs: readonly $T<A>[], i0: number, acc0: Acc) {
			let acc = acc0;
			const out: Acc[] = [];
			for (let i = i0; i < xs.length; i++) {
				acc = func(acc, xs[i] as $T<A>);
				out.push(acc);
			}
			return out;
		}
		return makeIF1(this.array, output, {
			evaluate: (xs) => {
				return evaluateScan(xs, 0, init);
			},
			forward: (xs, dxs, ys) => {
				if (dxs.isEmpty) {
					return output.empty;
				}
				const i0 = dxs.firstAffectedIndex;
				if (i0 === null) {
					return output.empty;
				}

				// TODO use xs1.slice(i0) after slicing for SpliceTable is implemented
				const xs1 = this.array.apply(xs, dxs);
				const toDelete = xs.length - i0;
				const acc0 = i0 === 0 ? init : (ys[i0 - 1] as Acc);
				return SpliceTable.fromSplice(
					i0,
					toDelete,
					evaluateScan(xs1, i0, acc0),
				);
			},
		});
	}

	csum<AOut extends AAtomic<number>>(
		func: (value: $T<A>) => number,
		init = 0,
		out = atomic<number>() as AOut,
	): IF1<AArray<A>, AArray<AOut>> {
		return this.scan((s, x) => s + func(x), init, out);
	}

	/** Flattens an array at depth 1. The residual is the cumulative sum of array lengths. */
	flat<A extends $A>(
		this: FArray<AArray<A>>,
	): IFR<AArray<AArray<A>>, AArray<A>, ACsum> {
		const csum: IF1<AArray<AArray<A>>, ACsum> = FArray.ofArray(this.array).csum(
			(xs) => xs.length,
		);
		const getOff = (csum: readonly number[], i: number): number =>
			i === 0 ? 0 : csum[i - 1]!;
		return makeIFR(csum.input, this.inner, csum.output, {
			evaluate: (xss: $T<AArray<AArray<A>>>): $T<APair<AArray<A>, ACsum>> => {
				const flattened: $T<A>[] = [];
				for (const xs of xss) {
					flattened.push(...xs);
				}
				return [flattened, csum.evaluate(xss)];
			},
			forward: (xss, dxss, [_ys, ss]) => {
				if (!(dxss instanceof SpliceTable)) {
					throw new Error("flat.forward: dxss not a SpliceTable");
				}
				const dss = csum.forward(xss, dxss, ss);
				const ss1 = csum.output.apply(ss, dss);
				const dys = new SpliceTable<$T<AArray<A>>, $D<AArray<A>>>(
					dxss.entries.flatMap(
						(
							entryParent: SpliceTableEntry<$T<AArray<A>>, $D<AArray<A>>>,
						): SpliceTableEntry<$T<A>, $D<A>>[] => {
							const { i: ixs, j: jxs } = entryParent;
							const i1 = getOff(ss, ixs);
							const j1 = getOff(ss1, jxs);
							if ("replace" in entryParent) {
								const flattened: $T<AArray<A>> = entryParent.replace.flat(1);
								const di1 = getOff(ss, ixs + entryParent.di) - i1;
								return [
									{
										i: i1,
										di: di1,
										j: j1,
										dj: flattened.length,
										replace: flattened,
									} satisfies SpliceEntry<$T<A>>,
								];
							}

							const dxs = entryParent.change;
							if (this.array.isEmpty(dxs)) {
								return [];
							}
							const r = this.array.isReplace(dxs);
							if (r !== null) {
								const replace = getReplaceOnly(r);
								return [
									{
										i: i1,
										di: xss[ixs]!.length,
										j: j1,
										dj: replace.length,
										replace,
									},
								];
							}

							return (dxs as SpliceTable<$T<A>, $D<A>>).entries.map(
								(
									entryChild: SpliceTableEntry<$T<A>, $D<A>>,
								): SpliceTableEntry<$T<A>, $D<A>> => {
									const i = getOff(ss, ixs) + entryChild.i;
									const j = getOff(ss1, jxs) + entryChild.j;
									if ("change" in entryChild) {
										// a sub-array has changed
										return {
											i,
											di: 1,
											j,
											dj: 1,
											change: entryChild.change,
										} satisfies ApplyEntry<$D<A>>;
									}
									return {
										i,
										di: entryChild.di,
										j,
										dj: entryChild.replace.length,
										replace: entryChild.replace,
									} satisfies SpliceEntry<$T<A>>;
								},
							);
						},
					),
				);
				return [dys, dss];
			},
		});
	}

	map1<B extends $A>(func: IFA<A, B> | IF1<A, B>): IF1<AArray<A>, AArray<B>> {
		return makeIF1(this.array, array(func.output), {
			evaluate: (xs: $T<AArray<A>>): $T<AArray<B>> =>
				xs.map((x) => func.evaluate(x)),
			forward: (xs, dxs, ys) =>
				dxs.map({
					evaluate: (_i, x) => func.evaluate(x),
					forward: (i, dx) => func.forward(xs[i], dx, ys[i]),
				}),
		});
	}

	mapR<B extends $A, R extends $A>(
		func: IFR<A, B, R>,
	): IFR<AArray<A>, AArray<B>, AArray<R>> {
		const outArray: AArray<B> = array(func.output.shape[0]);
		const outResidual: AArray<R> = array(func.output.shape[1]);
		const outPair: APair<B, R> = func.output;
		return makeIFR(this.array, outArray, outResidual, {
			evaluate: (xs: $T<AArray<A>>): $T<APair<AArray<B>, AArray<R>>> => {
				const pairs = xs.map((x) => func.evaluate(x));
				return [pairs.map((p) => p[0]), pairs.map((p) => p[1])];
			},
			forward: (xs, dxs, [ys, rs]) => {
				const dPairs = dxs.map({
					evaluate: (_i, x) => func.evaluate(x),
					forward: (i, dx) => func.forward(xs[i], dx, [ys[i], rs[i]]),
				});
				const dys: SpliceTable<$T<B>, $D<B>> = dPairs.map({
					evaluate: (_i, p) => p[0],
					forward: (_i, dp) => outPair.forwardGet("0", dp),
				});
				const drs: SpliceTable<$T<R>, $D<R>> = dPairs.map({
					evaluate: (_i, p) => p[1],
					forward: (_i, dp) => outPair.forwardGet("1", dp),
				});
				return outPair.trim([dys, drs]);
			},
		});
	}

	map<B extends $A>(func: IF<A, B>): IF<AArray<A>, AArray<B>> {
		if (func.kind === IFKind.IFR) {
			return this.mapR(func);
		}
		return this.map1(func);
	}

	flatMapR<B extends $A, R extends $A>(
		func: IFR<A, AArray<B>, R>,
	): IFR<
		AArray<A>,
		AArray<B>,
		APair<APair<AArray<AArray<B>>, AArray<R>>, ACsum>
	> {
		return composeR(
			this.mapR(func),
			FArray.of<AArray<B>>(func.output.shape[0]).flat(),
		);
	}

	flatMap1<B extends $A>(
		func: IFA<A, AArray<B>> | IF1<A, AArray<B>>,
	): IFR<AArray<A>, AArray<B>, APair<AArray<AArray<B>>, ACsum>> {
		return compose1R(this.map1(func), FArray.of<AArray<B>>(func.output).flat());
	}

	flatMap<B extends $A>(func: IF<A, AArray<B>>): IF<AArray<A>, AArray<B>> {
		if (func.kind === IFKind.IFR) {
			return this.flatMapR(func);
		}
		return this.flatMap1(func);
	}

	distr<C extends $A>(c: C): IF1<APair<AArray<A>, C>, AArray<APair<A, C>>> {
		const input = pair(this.array, c);
		const pairInner = pair(this.inner, c);
		const output = array(pairInner);
		return makeIF1(input, output, {
			evaluate: ([xs, c]) => xs.map((x) => [x, c]),
			forward: ([xs0, c0], dp, _xcs0) => {
				const [dxs, dc] = input.project(null, dp);
				if (input.shape[0].isEmpty(dxs) && input.shape[1].isEmpty(dc)) {
					return null;
				}

				if (isReplaceOnly(dxs)) {
					return REEVAL;
				}

				const dxs1 = (
					dxs ??
					SpliceTable.identity<$T<typeof pairInner>, $D<typeof pairInner>>()
				).map<$T<typeof pairInner>, $D<typeof pairInner>>({
					evaluate: (_i, x) => [x, c0],
					forward: (_i, dx) => [dx, c.empty],
				});
				const dxs2 = new SpliceTable<
					$T<typeof pairInner>,
					$D<typeof pairInner>
				>(
					Array(dxs1.mapLength(xs0.length))
						.fill(null)
						.map((_, i) => ({
							i,
							di: 1,
							j: i,
							dj: 1,
							change: [null, dc],
						})),
				);
				return output.trim(dxs1.combine(dxs2, pairInner));
			},
		});
	}

	distl<C extends $A>(c: C): IF1<APair<C, AArray<A>>, AArray<APair<C, A>>> {
		const input = pair(c, this.array);
		const pairInner = pair(c, this.inner);
		return makeIF1(input, array(pairInner), {
			evaluate: ([c, xs]) => xs.map((x) => [c, x]),
			forward: ([xs0, c0], dp, _xcs0) => {
				const [dc, dxs] = input.project(null, dp);
				if (input.shape[0].isEmpty(dxs) && input.shape[1].isEmpty(dc)) {
					return null;
				}

				if (isReplaceOnly(dxs)) {
					return REEVAL;
				}

				const dxs1 = (
					dxs ??
					SpliceTable.identity<$T<typeof pairInner>, $D<typeof pairInner>>()
				).map<$T<typeof pairInner>, $D<typeof pairInner>>({
					evaluate: (_i, x) => [c0, x],
					forward: (_i, dx) => [c.empty, dx],
				});
				const dxs2 = new SpliceTable<
					$T<typeof pairInner>,
					$D<typeof pairInner>
				>(
					Array(dxs1.mapLength(xs0.length))
						.fill(null)
						.map((_, i) => ({
							i,
							di: 1,
							j: i,
							dj: 1,
							change: [dc, null],
						})),
				);
				return dxs1.combine(dxs2, pairInner);
			},
		});
	}

	distrMap<C extends $A, B extends $A>(
		c: C,
		func: IF<APair<A, C>, B>,
	): IF<APair<AArray<A>, C>, AArray<B>> {
		const a: A = func.input.shape[0];
		return compose(this.distr(c), FArray.of(pair(a, c)).map(func));
	}

	distrFlatMap<C extends $A, B extends $A>(
		c: C,
		func: IF<APair<A, C>, AArray<B>>,
	): IF<APair<AArray<A>, C>, AArray<B>> {
		const a: A = func.input.shape[0];
		return compose(this.distr(c), FArray.of(pair(a, c)).flatMap(func));
	}
}

export const scan =
	<A extends $A>(input: AArray<A>) =>
	<Acc, AAcc extends AAtomic<Acc>>(
		func: (acc: Acc, value: $T<A>) => Acc,
		init: Acc,
		acc: AAcc,
	): IF1<AArray<A>, AArray<AAcc>> => {
		return FArray.ofArray(input).scan(func, init, acc);
	};

export const csum =
	<A extends $A>(input: AArray<A>) =>
	<AOut extends AAtomic<number>>(
		func: (value: $T<A>) => number,
		init = 0,
		out = atomic<number>() as AOut,
	): IF1<AArray<A>, AArray<AOut>> => {
		return FArray.ofArray(input).scan((s, x) => s + func(x), init, out);
	};

export const flat = <A extends $A>(
	input: AArray<AArray<A>>,
): IFR<AArray<AArray<A>>, AArray<A>, ACsum> => {
	return FArray.ofArray(input).flat();
};

/** Given predicate `f`, return `f(x) ? [x] : []`. Helper function for `filter`. */
export const condSingleton =
	<A extends $A>(input: A) =>
	(f: (value: $T<A>) => boolean): IFA<A, AArray<A>> => {
		const output = array(input);
		return condA(
			f,
			atomicFuncA(input, output, (x) => [x]),
			constant(input, output, []),
		);
	};

export const map =
	<A extends $A>(input: AArray<A>) =>
	<B extends $A>(func: IF<A, B>): IF<AArray<A>, AArray<B>> => {
		return FArray.ofArray(input).map(func);
	};

export const flatMap =
	<A extends $A>(input: AArray<A>) =>
	<B extends $A>(func: IF<A, AArray<B>>): IF<AArray<A>, AArray<B>> => {
		return FArray.ofArray(input).flatMap(func);
	};

export const singleton = <A extends $A>(input: A): IFA<A, AArray<A>> => {
	return makeIFA(input, array(input), {
		evaluate: (x) => [x],
		forward: (_x, dx) => SpliceTable.fromChange(0, dx),
	});
};

export const filter =
	<A extends $A>(input: AArray<A>) =>
	(f: (value: $T<A>) => boolean): IF<AArray<A>, AArray<A>> => {
		return flatMap<A>(input)<A>(condSingleton(input.inner)(f));
	};

export const distr = <A extends $A, C extends $A>(
	input: AArray<A>,
	toDist: C,
): IF1<APair<AArray<A>, C>, AArray<APair<A, C>>> => {
	return FArray.ofArray(input).distr(toDist);
};

export const distl = <C extends $A, A extends $A>(
	toDist: C,
	input: AArray<A>,
): IF<APair<C, AArray<A>>, AArray<APair<C, A>>> => {
	//const flipped = Pair.comm();
	return composer(Pair.comm(pair(toDist, input)))
		.pipe((t) => distr(t.shape[0], t.shape[1]))
		.pipe((t) => map(t)(Pair.comm(t.inner)))
		.build();
	// return B.compose(FArray.ofArray(input).distr(toDist));
};

export const distrMap =
	<A extends $A, C extends $A>(input: AArray<A>, c: C) =>
	<B extends $A>(
		func: IF<APair<A, C>, B>,
	): IF<APair<AArray<A>, C>, AArray<B>> => {
		return FArray.ofArray(input).distrMap(c, func);
	};

export const distrFlatMap =
	<A extends $A, C extends $A>(input: AArray<A>, c: C) =>
	<B extends $A>(
		func: IF<APair<A, C>, AArray<B>>,
	): IF<APair<AArray<A>, C>, AArray<B>> => {
		return FArray.ofArray(input).distrFlatMap(c, func);
	};

export const zip = <A extends $A, B extends $A>(
	_input: APair<AArray<A>, AArray<B>>,
): IF1<APair<AArray<A>, AArray<B>>, AArray<APair<A, B>>> => {
	throw new Error("TODO");
};

export const unzip = <A extends $A, B extends $A>(
	_input: AArray<APair<A, B>>,
): IF1<AArray<APair<A, B>>, APair<AArray<A>, AArray<B>>> => {
	throw new Error("TODO");
};

export * from "./cartesian";
