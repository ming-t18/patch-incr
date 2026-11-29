import type { APair } from "@/pair";
import type { $A } from "@/types/algebra";

export type OverwriteShape<
	Shape extends Record<Key, $A>,
	Shape1 extends Record<Key1, $A>,
	Key extends keyof Shape = keyof Shape,
	Key1 extends keyof Shape & keyof Shape1 = keyof Shape & keyof Shape1,
> = {
	[key in Key]: key extends keyof Shape1 ? Shape1[key] : Shape[key];
};

export type DistrShape<
	Shape extends Record<Key, $A>,
	T extends $A,
	Key extends keyof Shape = keyof Shape,
> = {
	[key in Key]: APair<Shape[key], T>;
};

export type AssignShape<
	Shape,
	KToAssign extends Key,
	AToAssign,
	Key extends keyof Shape = keyof Shape,
> = {
	[k in Key]: k extends KToAssign ? AToAssign : Shape[k];
};
