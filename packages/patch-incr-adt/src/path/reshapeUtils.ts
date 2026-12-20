import type { AArray, AArrayStack } from "@/array";
import type { HasDeriveKey } from "@/derive/key";
import type { ReshapeTupleRegistry } from "@/derive/reshapeTuple";
import type {
	DeriveGet,
	DeriveKey,
	DeriveShaped,
	KeyType,
	KInner,
} from "@/derive/shaped";
import type { AOptional } from "@/optional";
import type { ARecord } from "@/record";
import type { AnyTuple, ATuple, KeyOfTuple } from "@/tuple/tuple";
import type { $A } from "@/types";

export interface FromShapedRegistryInner<Inner1 extends $A> {
	AArray: AArray<Inner1>;
	AArrayStack: AArrayStack<Inner1>;
	AOptional: AOptional<Inner1>;
	// shouldn't be there due to it being a base class
	// AForwarding: AForwarding<Inner1>;
}

export interface FromShapedRegistryShaped<
	Shape1 extends object,
	Key1 extends KeyType = Shape1 extends AnyTuple
		? KeyOfTuple<Shape1>
		: keyof Shape1 & KeyType,
> {
	ARecord: Shape1 extends Record<Key1, $A> ? ARecord<Shape1, Key1> : never;
	ATaggedUnion: Shape1 extends Record<Key1, $A> ? ARecord<Shape1, Key1> : never;
	ATuple: Shape1 extends AnyTuple ? ATuple<Shape1> : never;
}

export type ReshapeInner<A extends $A, Inner1 extends $A, TFail = never> =
	A extends HasDeriveKey<
		[infer AKey extends keyof FromShapedRegistryInner<never>, ...unknown[]]
	>
		? KInner extends DeriveKey<A>
			? FromShapedRegistryInner<Inner1>[AKey]
			: TFail
		: TFail;

export type Reshape<
	A extends $A,
	Shape1 extends object,
	Key1 extends KeyType = Shape1 extends AnyTuple
		? KeyOfTuple<Shape1>
		: keyof Shape1 & KeyType,
	TFail = never,
> =
	A extends HasDeriveKey<
		[
			infer AKey extends keyof FromShapedRegistryShaped<never, never>,
			...unknown[],
		]
	>
		? FromShapedRegistryShaped<Shape1, Key1>[AKey]
		: TFail;

type ReshapeHelper<Shape0, Key0, K, V> = Shape0 extends AnyTuple
	? Shape0 extends AnyTuple
		? K extends keyof ReshapeTupleRegistry<AnyTuple, V>
			? ReshapeTupleRegistry<Shape0, V>[K]
			: never
		: never
	: {
			[k in (Key0 | K) & KeyType]: k extends K
				? V
				: k extends keyof Shape0 & Key0
					? Shape0[k] extends $A
						? Shape0[k]
						: never
					: never;
		};

export type ReshapeAtKey<
	A extends $A,
	K extends DeriveKey<A> | KeyType,
	V extends $A,
	TFail = never,
> = K extends KInner
	? /* KInner */ DeriveShaped<A> extends { inner: unknown }
		? ReshapeInner<A, V, TFail>
		: never
	: /* shaped */ DeriveShaped<A> extends {
				shape: infer Shape0;
			}
		? Reshape<
				A,
				ReshapeHelper<Shape0, DeriveKey<A>, K, V>,
				(DeriveKey<A> | K) & KeyType,
				TFail
			>
		: TFail;

export type EnumPaths<A extends $A> =
	DeriveShaped<A> extends never
		? []
		: DeriveKey<A> extends infer Ks extends KeyType
			? [] | { [k in Ks]: [k, ...EnumPaths<DeriveGet<A, k>>] }[Ks]
			: [];

export type ReshapeAtPath<
	A extends $A,
	Path extends KeyType[],
	V extends $A,
	TFail = never,
> = Path extends []
	? V
	: Path extends [infer K extends DeriveKey<A> | KeyType]
		? ReshapeAtKey<A, K, V, TFail>
		: Path extends [
					infer K extends DeriveKey<A>,
					...infer Rest extends KeyType[],
				]
			? K extends KeyType
				? DeriveGet<A, K, TFail> extends infer A1 extends $A
					? ReshapeAtPath<A1, Rest, V, TFail> extends infer VRes extends $A
						? ReshapeAtKey<A, K, VRes, TFail>
						: TFail
					: TFail
				: TFail
			: TFail;
