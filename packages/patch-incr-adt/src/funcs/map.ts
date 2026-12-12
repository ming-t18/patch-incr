import type { AMapValue } from "@/map";
import type { AForwarding } from "@/map/forward";
import type { $A } from "@/types";
import { type IFA, IFKind } from "@/types/func";
import type { IIsoA } from "@/types/func/iso";

export class FMapValue<A extends $A, T> {
	constructor(readonly map: AMapValue<A, T>) {}

	intro(): IFA<A, AMapValue<A, T>> {
		return {
			kind: IFKind.IFA,
			input: this.map.inner,
			output: this.map,
			evaluate: (x) => this.map.map(x),
			forward: (_x, dx) => dx,
		};
	}

	elim(): IFA<AMapValue<A, T>, A> {
		return {
			kind: IFKind.IFA,
			input: this.map,
			output: this.map.inner,
			evaluate: (x) => this.map.unmap(x),
			forward: (_x, dx) => dx,
		};
	}

	iso(): IIsoA<A, AMapValue<A, T>> {
		return { fwd: this.intro(), inv: this.elim() };
	}
}

export class FForwarding<AF extends AForwarding<AInner>, AInner extends $A> {
	constructor(readonly map: AF) {}

	// TODO use type punning casting (a : $T<AF> and a : $T<AInner>) on functions
	// TODO instead of intro/elim, we have compose(intro, ?) and compose(elim, ?), compose(I/E, ?, I/E) and so on

	intro(): IFA<AInner, AF> {
		return {
			kind: IFKind.IFA,
			input: this.map._underlying,
			output: this.map,
			evaluate: (x) => x,
			forward: (_x, dx) => dx,
		};
	}

	elim(): IFA<AF, AInner> {
		return {
			kind: IFKind.IFA,
			input: this.map,
			output: this.map._underlying,
			evaluate: (x) => x,
			forward: (_x, dx) => dx,
		};
	}

	iso(): IIsoA<AInner, AF> {
		return { fwd: this.intro(), inv: this.elim() };
	}
}
