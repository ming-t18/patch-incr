import { getReplaceOnly, isReplaceOnly, makeReplaceOnly } from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	BaseApplyClass,
	type ReplaceOnly,
} from "@/types";
import { UnionCaseError } from "@/union";

export function isReplaceUndefined(x: unknown): x is ReplaceOnly<undefined> {
	return isReplaceOnly(x) ? getReplaceOnly(x) === undefined : false;
}

export class AOptional<A extends $A> extends BaseApplyClass<
	$T<A> | undefined,
	$D<A> | ReplaceOnly<undefined>,
	A["empty"]
> {
	declare readonly "~apply": {
		readonly value: $T<A> | undefined;
		readonly change: ReplaceOnly<undefined> | $D<A>;
		readonly empty: A["~apply"]["empty"];
		readonly replace: A["~apply"]["replace"] | ReplaceOnly<undefined>;
		readonly internal: A["~apply"]["internal"];
	};

	readonly $type = "optional";
	readonly toUndefined = makeReplaceOnly(undefined);
	constructor(readonly inner: A) {
		super(inner.empty);
	}

	apply(
		value: $T<A> | undefined,
		change: $D<A> | ReplaceOnly<undefined>,
	): $T<A> | undefined {
		if (isReplaceUndefined(change)) {
			return undefined;
		}
		if (value === undefined) {
			if (this.inner.isEmpty(change)) {
				return value;
			}
			const rep = this.inner.isReplace(change);
			if (rep !== null) {
				return getReplaceOnly(rep);
			}

			throw new UnionCaseError("non-undefined", "undefined");
		}
		return this.inner.apply(value, change);
	}

	override canApply(
		value: $T<A> | undefined,
		change: $D<A> | ReplaceOnly<undefined>,
	): boolean {
		if (isReplaceUndefined(change)) {
			return true;
		}
		if (value === undefined) {
			return (
				this.inner.isEmpty(change) || this.inner.isReplace(change) !== null
			);
		}
		return this.inner.canApply(value, change);
	}

	fromReplace(value: $T<A> | undefined): $D<A> | ReplaceOnly<undefined> {
		if (value === undefined) {
			return makeReplaceOnly(undefined);
		}

		return this.inner.fromReplace(value);
	}

	isReplace(
		change: $D<A> | ReplaceOnly<undefined>,
	): ReplaceOnly<$T<A> | undefined> | null {
		if (isReplaceOnly<$T<A> | undefined>(change)) {
			return change;
		}
		return this.inner.isReplace(change);
	}

	combine(
		d1: $D<A> | ReplaceOnly<undefined>,
		d2: $D<A> | ReplaceOnly<undefined>,
	): $D<A> | ReplaceOnly<undefined> {
		if (isReplaceUndefined(d2)) {
			return d2;
		}
		if (isReplaceUndefined(d1)) {
			if (this.inner.isEmpty(d2)) {
				return d1;
			}
			const rep = this.inner.isReplace(d2);
			if (rep !== null) {
				return d2;
			}
			throw new UnionCaseError("undefined", "non-undefined");
		}
		return this.inner.combine(d1, d2);
	}

	override canCombine(
		d1: $D<A> | ReplaceOnly<undefined>,
		d2: $D<A> | ReplaceOnly<undefined>,
	): boolean {
		if (isReplaceUndefined(d2)) {
			return true;
		}
		if (isReplaceUndefined(d1)) {
			return this.inner.isEmpty(d2) || this.inner.isReplace(d2) !== null;
		}
		return this.inner.canCombine(d1, d2);
	}

	isEmpty(d: $D<A> | ReplaceOnly<undefined>): boolean {
		return isReplaceUndefined(d) ? false : this.inner.isEmpty(d);
	}

	override trim(
		d: $D<A> | ReplaceOnly<undefined>,
	): $D<A> | ReplaceOnly<undefined> {
		if (isReplaceUndefined(d)) {
			return d;
		}
		return this.inner.trim(d);
	}
}

export const optional = <A extends $A>(inner: A) => new AOptional<A>(inner);
