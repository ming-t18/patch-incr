import { getOutput } from "funcs";
import { ccondA } from "funcs/ccond";
import { composer } from "funcs/compose/chain";
import { makeIFA, REEVAL } from "funcs/helpers";
import type { UnionChangeEntry } from "union/types";
import { type AAtomic, atomic } from "@/atomic";
import { type APair, pair } from "@/pair";
import {
	getReplaceOnly,
	isReplaceOnly,
	makeReplaceOnly,
	maybeCombineDRO,
} from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	type Apply,
	BaseApplyClass,
	type DRO,
	type IFA,
	type IFK,
	type IFKind,
	type ReplaceOnly,
} from "@/types";
import { UnionCaseError } from "@/union";

export type TPartialApp<
	A extends $A,
	B extends $A,
	K extends IFKind = IFKind,
	C extends $A = $A,
> = readonly [IFK<K, APair<A, C>, B>, $T<C>];

/**
 * The only internal change of `APartialApp`. Due to `APartialApp` being a sigma-type,
 * the union discrimant `type` must be pesent.
 */
export type ParamChange<C extends $A> = UnionChangeEntry<C, $D<C>>;

/**
 * Unlike a proper pair `$D<APair<AAtomic<IFK<K, APair<A, C>, B>>, C>>`,
 * there is no internal change on the function itself.
 * Only the internal changes on parameter `C`.
 */
export type DPartialApp<
	A extends $A,
	B extends $A,
	K extends IFKind = IFKind,
	C extends $A = $A,
> = ParamChange<C> | DRO<TPartialApp<A, B, K, C>>;

/**
 * An instance of a partial function application, `[f, c]` where `f : [A, C] -> B`.
 *
 * Without specifying the last type parameter `C`, this becomes
 * an existential type `exists C. APair<IF<APair<A, C>, B>, C>`.
 *
 * In the value-type, the `C` can be retrieved from the `input`-type of the `IF`.
 * In the change-type, the `C` is present in the internal change and it's treated
 * like a union case (affecting `canApply/canCombine`).
 *
 * An alternative design is to have `f : AFunc`, which in turn contains `APartialApp`
 * recursively.
 */
export class APartialApp<
		A extends $A,
		B extends $A,
		K extends IFKind = IFKind,
		C extends $A = $A,
	>
	extends BaseApplyClass<TPartialApp<A, B, K, C>, DPartialApp<A, B, K, C>, null>
	implements Apply<TPartialApp<A, B, K, C>, DPartialApp<A, B, K, C>>
{
	"~apply": {
		readonly value: TPartialApp<A, B, K, C>;
		readonly change: DPartialApp<A, B, K, C>;
		readonly empty: null;
		readonly replace: ReplaceOnly<TPartialApp<A, B, K, C>>;
		readonly internal: ParamChange<C>;
	};

	#cache: WeakMap<C, APair<AAtomic<IFK<K, APair<A, C>, B>>, C>>;
	constructor(
		readonly input: A,
		readonly output: B,
	) {
		super(null);
		this.#cache = new WeakMap();
	}

	paramChange(c: C, dc: $D<C>): ParamChange<C> {
		return { type: c, change: dc };
	}

	apply(
		value: TPartialApp<A, B, K, C>,
		change: DPartialApp<A, B, K, C>,
	): TPartialApp<A, B, K, C> {
		if (change === null) {
			return value;
		}
		if (isReplaceOnly(change)) {
			return getReplaceOnly(change);
		}
		const { type: c, change: dc } = change;
		return [value[0], c.apply(value[1], dc)];
	}

	canApply(
		value: TPartialApp<A, B, K, C>,
		change: DPartialApp<A, B, K, C>,
	): boolean {
		if (change === null || isReplaceOnly(change)) {
			return true;
		}
		const { type: c, change: dc } = change;
		return c.canApply(value[1], dc);
	}

	fromReplace(value: TPartialApp<A, B, K, C>): DPartialApp<A, B, K, C> {
		return this.fromReplace(value);
	}

	isReplace(change: DPartialApp<A, B, K, C>): DRO<TPartialApp<A, B, K, C>> {
		return isReplaceOnly(change) ? change : null;
	}

	isEmpty(value: DPartialApp<A, B, K, C>) {
		return value === null;
	}

	getInner(
		value: $T<APair<AAtomic<IFK<K, APair<A, C>, B>>, C>>,
	): APair<AAtomic<IFK<K, APair<A, C>, B>>, C> {
		const c: C = value[0].input.shape[1];
		const res = this.#cache.get(c);
		if (res) {
			return res;
		}

		const res1 = pair(atomic<IFK<K, APair<A, C>, B>>(), c);
		this.#cache.set(c, res1);
		return res1;
	}

	combine(
		a: DPartialApp<A, B, K, C>,
		b: DPartialApp<A, B, K, C>,
	): DPartialApp<A, B, K, C> {
		return maybeCombineDRO<TPartialApp<A, B, K, C>, DPartialApp<A, B, K, C>>(
			a,
			b,
			(x, dx) => makeReplaceOnly(this.apply(x, dx)),
			(da, db) => {
				if (da.change !== db.change) {
					throw new UnionCaseError("<param type>", "<param type>");
				}

				const c = da.change;
				return { type: c, change: c.combine(da.change, db.change) };
			},
		);
	}

	override canCombine(
		da: DPartialApp<A, B, K, C>,
		db: DPartialApp<A, B, K, C>,
	): boolean {
		if (da === null || db === null) {
			return true;
		}
		if (isReplaceOnly<TPartialApp<A, B, K, C>>(da)) {
			return this.canApply(getReplaceOnly(da), db);
		}
		if (isReplaceOnly(db)) {
			return true;
		}
		return da.type === db.type;
	}
}

export type APartialAppA<
	A extends $A,
	B extends $A,
	C extends $A = $A,
> = APartialApp<A, B, IFKind.IFA, C>;

/** Type-safe way to consume the existential type `$T<APartialApp<...>>` */
export const consumePartialApp = <
	R,
	A extends $A,
	B extends $A,
	K extends IFKind = IFKind,
>(
	pa: $T<APartialApp<A, B, K>>,
	func: <C extends $A>(ctx: C, pApp: $T<APartialApp<A, B, K, C>>) => R,
	_kind?: K,
): R => func(pa[0].input.shape[1], pa);

type _Test = APartialApp<$A, $A, IFKind.IFA>;
type _Test1 = APartialApp<$A, $A>;

export const introPartialApp = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	a: A,
	b: B,
	c: C,
	_kind?: K,
): IFA<APair<AAtomic<IFK<K, APair<A, C>, B>>, C>, APartialApp<A, B, K, C>> => {
	const input = pair(atomic<IFK<K, APair<A, C>, B>>(), c);
	const output = new APartialApp<A, B, K, C>(a, b);
	return makeIFA(input, output, {
		evaluate: (x) => x,
		forward: (_x, dx) => {
			const [df, dc] = dx;
			if (!input.shape[0].isEmpty(df)) {
				return REEVAL;
			}

			return output.paramChange(c, dc);
		},
	});
};

export const introPartialAppFixedFunc = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	func: IFK<K, APair<A, C>, B>,
): IFA<C, APartialApp<A, B, K, C>> => {
	const [a, c] = func.input.shape;
	const b = getOutput(func);
	const input = c;
	const output = new APartialApp<A, B, K, C>(a, b);
	return makeIFA(input, output, {
		evaluate: (x) => [func, x],
		forward: (_x, dc) => output.paramChange(c, dc),
	});
};

export const wrapPartialApp = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	pa: TPartialApp<A, B, K, C>,
	_kind?: K,
): TPartialApp<A, B, K> => pa as never;

export const elimPartialApp = <
	A extends $A,
	B extends $A,
	C extends $A,
	K extends IFKind = IFKind,
>(
	a: A,
	b: B,
	c: C,
	_kind?: K,
): IFA<APartialApp<A, B, K, C>, APair<AAtomic<IFK<K, APair<A, C>, B>>, C>> => {
	const input = new APartialApp<A, B, K, C>(a, b);
	const output = pair(atomic<IFK<K, APair<A, C>, B>>(), c);
	return makeIFA(input, output, {
		evaluate: (x) => x,
		forward: (x, dx) => {
			const { type: c1, change: dc } = dx;
			const [, c0] = x;
			if (c0 !== c1) {
				throw new UnionCaseError("<context type>", "<context type>");
			}
			return [null, dc];
		},
	});
};

export const elimPartialAppWithA =
	<A extends $A, B extends $A>(a: A, b: B) =>
	<R extends $A, K extends IFKind = IFKind>(
		output: R,
		getCont: <C extends $A>(
			c: C,
			elimed: APair<AAtomic<IFK<K, APair<A, C>, B>>, C>,
		) => IFA<APair<AAtomic<IFK<K, APair<A, C>, B>>, C>, R>,
		_kind?: K,
	): IFA<APartialApp<A, B, K>, R> => {
		type Res = IFA<APartialApp<A, B, K>, R>;
		const input = new APartialApp<A, B, K>(a, b);
		return ccondA(input, (pa) => pa[0].input.shape[1])(
			output,
			<C0 extends $A>(pa: $T<typeof input>, c0: C0) =>
				consumePartialApp<Res, A, B, K>(pa, <C extends $A>(): Res => {
					const c: C = c0 as never;
					const res: IFA<APartialApp<A, B, K, C>, R> = composer(
						elimPartialApp<A, B, C, K>(a, b, c),
					)
						.pipe((t) => getCont(c, t))
						.build();
					// @ts-expect-error Wrap the existential type
					return res;
				}),
		);
	};
