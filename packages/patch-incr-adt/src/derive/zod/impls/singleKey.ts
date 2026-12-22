import type { $A, $T } from "types";
import z from "zod";
import { singleKey } from "@/helpers/shape";
import { ASingleKey } from "@/map";
import type { Zod } from "../types";
import { unwrapZodType } from "../utils";

declare module "@/map" {
	export interface ASingleKey<K extends string | symbol, A extends $A> {
		zodType(): Zod<Record<K, $T<A>>>;
	}
}

ASingleKey.prototype.zodType = function <
	K extends string | symbol,
	A extends $A,
>(this: ASingleKey<K, A>, strict = false) {
	return z.strictObject(
		singleKey(this.key as K, unwrapZodType(this.inner, strict)),
	);
};
