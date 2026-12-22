import type { $A } from "@/types/algebra";
import type { DeriveTaggedUnionValue } from "@/union";
import { ATaggedUnion } from "@/union/tagged";
import type { Zod } from "../types";

declare module "@/union/tagged" {
	export interface ATaggedUnion<
		Shape extends Record<Key, $A>,
		Key extends string & keyof Shape = string & keyof Shape,
	> {
		zodType(strict?: boolean): Zod<DeriveTaggedUnionValue<Shape, Key>>;
	}
}

ATaggedUnion.prototype.zodType = function <
	Shape extends Record<Key, $A>,
	Key extends string & keyof Shape = string & keyof Shape,
>(
	this: ATaggedUnion<Shape, Key>,
	strict = false,
): Zod<DeriveTaggedUnionValue<Shape, Key>> {
	return this.union.zodType(strict);
};
