import type { $A, $D, $T, Apply, ApplyStructure, ReplaceOnly } from "types";

export class AForwarding<AInner extends $A>
	implements Apply<$T<AInner>, $D<AInner>>
{
	declare readonly "~apply": {
		readonly value: $T<AInner>;
		readonly change: $D<AInner>;
		readonly empty: AInner["~apply"]["empty"];
		readonly replace: AInner["~apply"]["replace"];
		readonly internal: AInner["~apply"]["internal"];
	};
	readonly #inner: AInner;
	constructor(inner: AInner) {
		this.#inner = inner;
	}

	get structure(): ApplyStructure {
		return this.#inner.structure;
	}
	get empty() {
		return this.#inner.empty;
	}
	get _underlying() {
		return this.#inner;
	}

	apply(value: $T<AInner>, change: $D<AInner>): $T<AInner> {
		return this.#inner.apply(value, change);
	}
	canApply(value: $T<AInner>, change: $D<AInner>): boolean {
		return this.#inner.canApply(value, change);
	}
	trim(change: $D<AInner>): $D<AInner> {
		return this.#inner.trim(change);
	}
	fromReplace(value: $T<AInner>): $D<AInner> {
		return this.#inner.fromReplace(value);
	}
	isReplace(value: $D<AInner>): ReplaceOnly<$T<AInner>> | null {
		return this.#inner.isReplace(value);
	}
	combine(a: $D<AInner>, b: $D<AInner>): $D<AInner> {
		return this.#inner.combine(a, b);
	}
	canCombine(a: $D<AInner>, b: $D<AInner>): boolean {
		return this.#inner.canCombine(a, b);
	}
	isEmpty(value: $D<AInner>): boolean {
		return this.#inner.isEmpty(value);
	}

	toString() {
		return `[${this.constructor.name}]`;
	}
}
