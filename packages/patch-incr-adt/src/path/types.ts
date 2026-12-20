import type * as ds from "@/derive/shaped";
import type * as rs from "@/path/reshapeUtils";
import type { $A } from "@/types";

export type { KInner } from "@/derive/shaped";

export type KeyOfShape<S extends object> = ds.KeyOfShape<S>;

export type $Key<A extends $A> = ds.DeriveKey<A>;
export type $Shape<A extends $A> = ds.DeriveShape<A>;
export type $ShapeDef<A extends $A> = ds.DeriveShaped<A>;
export type $Get<A extends $A, K extends $Key<A>> = ds.DeriveGet<
	A,
	K & ds.KeyType
>;

export type $Paths<A extends $A> = rs.EnumPaths<A>;

export type {
	Reshape,
	ReshapeAtKey,
	ReshapeAtPath,
} from "@/path/reshapeUtils";
