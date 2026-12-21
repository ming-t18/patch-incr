import type { KeyOfShape } from "@/derive/shaped";
import type { AEither } from "@/either";
import type { APair } from "@/pair/pair";
import type { ReshapeAtKey } from "@/path/reshapeUtils";
import type { AnyTuple } from "@/tuple";
import type { $A } from "@/types";
import type { AIgnored } from "@/unit";

export type AExtractResidual<
	Kind extends "union" | "product",
	ASumOrProd extends $A,
	Shape extends Record<string, $A> | AnyTuple,
	Key extends KeyOfShape<Shape>,
	K extends Key,
> = Shape extends { [k in K & Key]: infer AFocus extends $A }
	? Kind extends "product"
		? APair<AFocus, ReshapeAtKey<ASumOrProd, K, AIgnored>>
		: AEither<ASumOrProd, AFocus>
	: never;

// export type IsoTypeFromInner<T extends $A, S> = S extends {
// 	kind: infer K;
// 	inner: infer AInner;
// 	indexType?: undefined;
// }
// 	? /* TODO */ never
// 	: never;

// export type IsoTypeFromShaped<T extends $A, S> = S extends {
// 	kind: infer K;
// 	shape: infer Shape;
// 	key: infer Key;
// 	indexType?: undefined;
// }
// 	? K extends K
// 		? IIsoA<T, AExtractResidual<T, Shape, Key>>
// >
// 		: never
// 	: never
//
// export type IsoTypeFromShape<T extends $A, S extends BaseShaped> = S extends {
// 	inner: $A;
// }
// 	? IsoTypeFromInner<S>
// 	: S extends { shape: S }
// 		? IsoTypeFromShaped<S>
// 		: never;
