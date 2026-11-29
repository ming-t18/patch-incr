import type { $A, $T, AssignShape, OverwriteShape } from "@/types";
import { type AUnion, type DeriveUnionDisc, union } from ".";

export type AUnionPick<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
	KeyToInclude extends Key = never,
	D1 extends DeriveUnionDisc<Shape, KeyToInclude> = DeriveUnionDisc<
		Shape,
		KeyToInclude
	>,
> = AUnion<Pick<Shape, KeyToInclude>, KeyToInclude, D1>;

export const pick = <
	Map extends Record<Key, $A>,
	Key extends keyof Map = keyof Map,
	ToIncludeR extends Record<never, unknown> = Record<never, unknown>,
	D1 extends DeriveUnionDisc<
		Pick<Map, Key & keyof ToIncludeR>,
		Key & keyof ToIncludeR
	> = DeriveUnionDisc<
		Pick<Map, Key & keyof ToIncludeR>,
		Key & keyof ToIncludeR
	>,
>(
	{ shape, getDiscrimant }: AUnion<Map, Key>,
	toInclude: ToIncludeR,
): AUnionPick<Map, Key, Key & keyof ToIncludeR, D1> => {
	const keys: (Key & keyof ToIncludeR)[] = Object.keys(toInclude) as never[];
	const shape1: Pick<Map, Key & keyof ToIncludeR> = {} as never;
	for (const key of keys) {
		shape1[key] = shape[key];
	}
	return union<typeof shape1, Key & keyof ToIncludeR, D1>(
		shape1,
		// Re-using discrimant works due to subsetting
		getDiscrimant as never,
	);
};

export type AUnionOmit<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
	KToExclude extends Key = never,
> = AUnion<Omit<Shape, KToExclude>, Exclude<Key, KToExclude>>;

export type DeriveUnionAssignDisc<
	Shape extends Record<Key, $A>,
	KToAssign extends Key,
	AToAssign extends $A,
	Key extends keyof Shape = keyof Shape,
> = DeriveUnionDisc<
	{
		[k in Key]: k extends KToAssign ? AToAssign : Shape[k];
	},
	Key
>;

export type AUnionAssign<
	Shape extends Record<Key, $A>,
	KToAssign extends Key,
	Value extends $A,
	Key extends keyof Shape = keyof Shape,
	D1 extends DeriveUnionAssignDisc<
		Shape,
		KToAssign,
		Value,
		Key
	> = DeriveUnionAssignDisc<Shape, KToAssign, Value, Key>,
> = AUnion<AssignShape<Shape, KToAssign, Value, Key>, Key, D1>;

export const omit = <
	Map extends Record<Key, $A>,
	Key extends keyof Map = keyof Map,
	ToExcludeR extends Record<never, unknown> = Record<never, unknown>,
>(
	{ shape, getDiscrimant }: AUnion<Map, Key>,
	toExclude: ToExcludeR,
): AUnionOmit<Map, Key, Key & keyof ToExcludeR> => {
	const shape1: Map = { ...shape };
	for (const key of Object.keys(toExclude)) {
		// @ts-expect-error Can't be checked
		delete shape1[key];
	}
	// @ts-expect-error Can't be checked
	return union<typeof shape1, Key & keyof ToExcludeR>(shape1, getDiscrimant);
};

export const merge = <
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
	Shape1 extends Record<string, $A> = Record<string, never>,
>(
	{ shape, getDiscrimant }: AUnion<Shape, Key>,
	shape1: Shape1,
): AUnion<Shape & Shape1, Key | keyof Shape1> => {
	const shape2: Shape & Shape1 = { ...shape } as never;
	for (const key of Object.keys(shape1)) {
		// @ts-expect-error Can't be checked
		shape2[key] = shape1[key];
	}
	return union(shape2, getDiscrimant);
};

export const overwrite = <
	Shape extends Record<Key, $A>,
	Shape1 extends Record<Key1, $A>,
	Key extends keyof Shape = keyof Shape,
	Key1 extends keyof Shape & keyof Shape1 = keyof Shape & keyof Shape1,
>(
	{ shape, getDiscrimant, keys }: AUnion<Shape, Key>,
	shape1: Shape1,
): AUnion<OverwriteShape<Shape, Shape1, Key, Key1>, Key> => {
	const shape2: OverwriteShape<Shape, Shape1, Key, Key1> = {
		...shape,
	} as never;
	for (const key of keys) {
		// @ts-expect-error Can't be checked
		shape2[key] = Object.hasOwn(shape1, key) ? shape1[key] : shape2[key];
	}
	return union(shape2, getDiscrimant);
};

export const assign = <
	Shape extends Record<Key, $A>,
	KToAssign extends Key,
	AToAssign extends $A,
	Key extends keyof Shape = keyof Shape,
	D extends DeriveUnionDisc<Shape, Key> = DeriveUnionDisc<Shape, Key>,
	D1 extends DeriveUnionAssignDisc<
		Shape,
		KToAssign,
		AToAssign,
		Key
	> = DeriveUnionAssignDisc<Shape, KToAssign, AToAssign, Key>,
>(
	{ shape }: AUnion<Shape, Key, D>,
	k: KToAssign,
	value: AToAssign,
	newGetDiscrimant: D1,
): AUnionAssign<Shape, KToAssign, AToAssign, Key, D1> => {
	// @ts-expect-error Need to overwrite a key
	const shape1: { [k in Key]: k extends KToAssign ? AToAssign : Shape[k] } = {
		...shape,
	};
	// @ts-expect-error Can't be checked
	shape1[k] = value;
	return union(shape1, newGetDiscrimant);
};
