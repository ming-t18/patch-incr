import type { $A, $D, $T } from "@/types";
import type { ATaggedUnion, UnionChangeEntry } from "@/union";

export interface Left<T extends $A> {
	left: $T<T>;
}
export interface Right<T extends $A> {
	right: $T<T>;
}

export type EitherDisc<L extends $A, R extends $A> = {
	readonly "~disc": unique symbol;
} & ((input: Left<L> | Right<R>) => "left" | "right");

export type AEither<L extends $A, R extends $A> = ATaggedUnion<
	{ left: L; right: R },
	"left" | "right"
>;

export type DeriveEitherShapedChange<L extends $A, R extends $A> =
	| UnionChangeEntry<"left", $D<L>>
	| UnionChangeEntry<"right", $D<R>>;

export type DEither<A extends $A, B extends $A> = $D<AEither<A, B>>;
