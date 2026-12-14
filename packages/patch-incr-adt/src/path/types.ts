import type { $A } from "types";
import type * as ds from "@/derive/shaped";

export type { KInner } from "@/derive/shaped";

export type $Key<A extends $A> = ds.DeriveKey<A>;
export type $Shape<A extends $A> = ds.DeriveShape<A>;
export type $ShapeDef<A extends $A> = ds.DeriveShaped<A>;
export type $Get<A extends $A, K extends $Key<A>> = ds.DeriveGet<
	A,
	K & ds.KeyType
>;

export type $Paths<A extends $A> =
	$Key<A> extends ds.KeyType
		? { [k in $Key<A>]: [k, ...$Paths<$Get<A, k>>] }[$Key<A>]
		: [];

// TODO fix this
export type WithShape<
	_A extends $A,
	S1 extends Record<K1, $A>,
	K1 extends keyof S1 = keyof S1,
> = never;
