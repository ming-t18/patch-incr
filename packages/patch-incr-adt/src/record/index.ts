import { BaseProductShaped } from "@/product";
import type { $A, $D, $T } from "@/types/algebra";
import type { DeriveRecordChange, DeriveRecordValue } from "./types";

export class ARecord<
	Shape extends Record<Key, $A>,
	Key extends keyof Shape = keyof Shape,
> extends BaseProductShaped<DeriveRecordValue<Shape, Key>, Shape, Key> {
	readonly $type = "record";

	constructor(shape: Shape, keys: Key[] = Object.keys(shape) as never[]) {
		super(shape, keys);
	}

	override fromRecord = (
		input: DeriveRecordValue<Shape, Key>,
	): DeriveRecordValue<Shape, Key> => input;
	override toRecord = (
		input: DeriveRecordValue<Shape, Key>,
	): DeriveRecordValue<Shape, Key> => input;

	override assign(
		value: DeriveRecordValue<Shape, Key>,
		change: Readonly<Partial<{ [k in Key]: $T<Shape[k]> }>>,
	): DeriveRecordValue<Shape, Key> {
		const value1: typeof value = { ...value };
		for (const key of Object.keys(change)) {
			// @ts-expect-error Bypassing readonly
			value1[key] = change[key];
		}
		return value1;
	}

	override get<K extends Key>(
		value: DeriveRecordValue<Shape, Key>,
		key: K,
	): $T<Shape[K]> {
		return value[key];
	}

	fromMap(
		md: { readonly [k in Key]?: $D<Shape[k]> | undefined },
	): DeriveRecordChange<Shape, Key> {
		const m1: Partial<DeriveRecordChange<Shape, Key>> = {};
		for (const key of this.keys) {
			if (Object.hasOwn(md, key)) {
				// @ts-expect-error Indexing by key
				m1[key] = md[key];
			}
		}
		return m1 as DeriveRecordChange<Shape, Key>;
	}
	fromMapReplace(
		mr: { readonly [k in Key]?: $T<Shape[k]> | undefined },
	): DeriveRecordChange<Shape, Key> {
		const m1: Partial<DeriveRecordChange<Shape, Key>> = {};
		for (const key of this.keys) {
			if (Object.hasOwn(mr, key)) {
				// @ts-expect-error Indexing by key
				m1[key] = this.shape[key].fromReplace(mr[key]);
			}
		}
		return m1 as DeriveRecordChange<Shape, Key>;
	}
}
export const record = <
	Map extends Record<Key, $A>,
	Key extends keyof Map = keyof Map,
>(
	map: Map,
) => new ARecord<Map, Key>(map);
