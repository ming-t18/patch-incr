import type { APair } from "pair";
import type { BaseMapShaped } from "product/mapping";
import type { ATuple } from "tuple";
import type { $A, $T, IFA } from "types";
import type { AArray } from "@/array";
import type { AAtomic } from "@/atomic";

export const has = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<APair<AM, AK>, AAtomic<boolean>> => {
	throw new Error("TODO");
};

export const get = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<APair<AM, AK>, AV> => {
	throw new Error("TODO");
};

export const remove = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<APair<AM, AK>, AV> => {
	throw new Error("TODO");
};

export const set = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<ATuple<[AM, AK, AV]>, AM> => {
	throw new Error("TODO");
};

export const size = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<AM, AAtomic<number>> => {
	throw new Error("TODO");
};

export const keys = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<AM, AArray<AK>> => {
	throw new Error("TODO");
};

export const entries = <
	AM extends BaseMapShaped<M, DM, $T<AK>, AV>,
	AK extends $A,
	AV extends $A,
	M,
	DM,
>(
	_map: AM,
): IFA<AM, AArray<APair<AK, AV>>> => {
	throw new Error("TODO");
};
