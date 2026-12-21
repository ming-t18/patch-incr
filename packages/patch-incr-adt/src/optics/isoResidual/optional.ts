import type { AEither } from "either";
import type { $A } from "types";
import type { IIsoA } from "types/func/iso";
import type { AUnit } from "unit";
import type { AOptional } from "@/optional";

export const optionalToUnionIso = <A extends $A>(
	_opt: AOptional<A>,
): IIsoA<AOptional<A>, AEither<AUnit, A>> => {
	throw new Error("TODO");
};
