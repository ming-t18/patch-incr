import { getReplaceOnly, isReplaceOnly, makeReplaceOnly } from "@/replaceOnly";
import {
	type $A,
	type $D,
	type $T,
	type Apply,
	BaseApplyClass,
	type DRO,
	type ReplaceOnly,
} from "@/types";
import type { DeriveMappingValue } from "./types";

export enum MappingKind {
	Total = "Total",
	Partial = "Partial",
}

export type InferMappingHas<K extends MappingKind> =
	K extends MappingKind.Partial ? boolean : true;
export type InferMappingGet<
	T,
	K extends MappingKind,
> = K extends MappingKind.Partial ? T | undefined : T;

export interface HasFromToMap<Mapping, Key, AValue extends $A> {
	readonly fromMap: (mappingFrom: DeriveMappingValue<Key, AValue>) => Mapping;
	readonly toMap: (mapping: Mapping) => DeriveMappingValue<Key, AValue>;
}

/**
 * Interface implementing the mapping operations of a value `Mapping` having keys of type `Key`
 * and values of type `Value`.
 *
 * There are two kinds of mappings: `Partial` and `Total`.
 *
 * - A partial mapping behaves like a typical `Map<Key, Value>`, with a *finite* collection of key-value pairs.
 * Not all key have a corresponding value.
 *
 * - A total mapping behaves like a fucntion `(key: Key) => Value`. For any given key, there is a corresponding
 * value.
 *
 * For a total mapping, the `delete` method must throw an exception, as indicated by the return type `never`.
 *
 * ## Infinite total mappings
 * If the set of `Key` is infinite and the mapping is `Total`, methods that would iterate all keys can diverge
 * (throwing an exception or getting into an infinite loop). This includes:
 *
 * - `keys, entries, size, fromMap`
 */
export interface MappingOps<
	Mapping,
	Key,
	Value,
	Kind extends MappingKind = MappingKind.Partial,
> {
	readonly kind: Kind;
	readonly keys: (mapping: Mapping) => Iterable<Key>;
	readonly entries: (mapping: Mapping) => Iterable<[Key, Value]>;
	readonly assign: (mapping: Mapping, mergeWith: Mapping) => Mapping;
	readonly assignMap: (mapping: Mapping, mergeWith: Map<Key, Value>) => Mapping;
	/** Might mutate `map` */
	readonly fromMap: (map: Map<Key, Value>) => Mapping;
	readonly get: (mapping: Mapping, key: Key) => InferMappingGet<Value, Kind>;
	readonly has: (mapping: Mapping, key: Key) => InferMappingHas<Kind>;
	readonly set: (mapping: Mapping, key: Key, value: Value) => Mapping;
	readonly delete: (
		mapping: Mapping,
		key: Key,
	) => Kind extends MappingKind.Partial ? Mapping : never;

	readonly size: (mapping: Mapping) => number;
	readonly isEmpty: (mapping: Mapping) => boolean;
}

/** An implementation of `MappingOps` for `Map`/`ReadonlyMap` */
export class MapOps<K, V>
	implements MappingOps<ReadonlyMap<K, V>, K, V, MappingKind.Partial>
{
	static readonly #INSTANCE = new MapOps<unknown, unknown>();
	static getInstance<K, V>(): MapOps<K, V> {
		return MapOps.#INSTANCE as never;
	}

	readonly kind = MappingKind.Partial;

	empty() {
		return new Map();
	}
	keys(m: ReadonlyMap<K, V>) {
		return m.keys();
	}
	entries(m: ReadonlyMap<K, V>) {
		return m.entries();
	}
	assign(mapping: ReadonlyMap<K, V>, other: ReadonlyMap<K, V>) {
		const m1 = new Map<K, V>(mapping);
		for (const [k, v] of other.entries()) {
			m1.set(k, v);
		}
		return m1;
	}
	assignMap(mapping: ReadonlyMap<K, V>, other: Map<K, V>) {
		return this.assign(mapping, other);
	}
	fromMap(map: Map<K, V>) {
		return map;
	}
	get(mapping: ReadonlyMap<K, V>, key: K) {
		return mapping.get(key);
	}
	has(mapping: ReadonlyMap<K, V>, key: K) {
		return mapping.has(key);
	}
	set(mapping: ReadonlyMap<K, V>, key: K, value: V) {
		const map1 = new Map(mapping);
		map1.set(key, value);
		return map1;
	}
	delete(mapping: ReadonlyMap<K, V>, key: K) {
		const map1 = new Map(mapping);
		map1.delete(key);
		return map1;
	}
	size(mapping: ReadonlyMap<K, V>) {
		return mapping.size;
	}
	isEmpty(mapping: ReadonlyMap<K, V>) {
		return mapping.size === 0;
	}
}

/** A total mapping represented by a function. */
export type FuncMap<K, V> = (key: K) => V;

export class FuncMapOps<K, V>
	implements MappingOps<FuncMap<K, V>, K, V, MappingKind.Total>
{
	readonly kind = MappingKind.Total;
	constructor(
		readonly iterKeys: () => Iterable<K>,
		readonly fixedSize: number | null,
	) {}

	keys(_mapping: FuncMap<K, V>): Iterable<K> {
		return this.iterKeys();
	}

	*entries(mapping: FuncMap<K, V>): Iterable<[K, V]> {
		for (const k of this.iterKeys()) {
			yield [k, mapping(k)];
		}
	}
	assign(_mapping: FuncMap<K, V>, mergeWith: FuncMap<K, V>): FuncMap<K, V> {
		return mergeWith;
	}
	assignMap(_mapping: FuncMap<K, V>, mergeWith: Map<K, V>): FuncMap<K, V> {
		return this.fromMap(mergeWith);
	}
	fromMap(map: Map<K, V>): FuncMap<K, V> {
		return (k: K) => map.get(k) as V;
	}
	get(mapping: FuncMap<K, V>, key: K): V {
		return mapping(key);
	}
	has(_mapping: FuncMap<K, V>, _key: K): true {
		return true;
	}
	set(mapping: FuncMap<K, V>, key: K, value: V): FuncMap<K, V> {
		return (k: K) => (k === key ? value : mapping(k));
	}
	delete(_mapping: FuncMap<K, V>, _key: K): never {
		throw new Error("cannot delete from a total map");
	}
	size(_mapping: FuncMap<K, V>) {
		if (this.fixedSize !== null) {
			return this.fixedSize;
		}
		let i = 0;
		for (const _ of this.iterKeys()) {
			i++;
		}
		return i;
	}
	isEmpty(mapping: FuncMap<K, V>): boolean {
		return this.size(mapping) === 0;
	}
}

/**
 * Base class for an instance of `Apply` for mapping-based types.
 * The value and change types can have different mapping representations of the same key type.
 */
export abstract class BaseMapShaped<Mapping, DMapping, Key, AValue extends $A>
	extends BaseApplyClass<Mapping, DMapping | DRO<Mapping>, null>
	implements Apply<Mapping, DMapping | DRO<Mapping>>
{
	declare readonly "~apply": {
		readonly value: Mapping;
		readonly change: DMapping | DRO<Mapping>;
		readonly empty: null;
		readonly replace: ReplaceOnly<Mapping>;
		readonly internal: DMapping;
	};

	constructor(
		readonly value: AValue,
		readonly valueOps: MappingOps<Mapping, Key, $T<AValue>>,
		readonly changeOps: MappingOps<DMapping, Key, $D<AValue>>,
	) {
		super(null);
	}

	apply(value: Mapping, change: DMapping | DRO<Mapping>): Mapping {
		if (change === null) {
			return value;
		}
		if (isReplaceOnly<Mapping>(change)) {
			return getReplaceOnly(change);
		}

		const change1: Map<Key, $D<AValue>> = new Map();
		for (const [key, v] of this.valueOps.entries(value)) {
			if (!this.changeOps.has(change, key)) continue;

			change1.set(
				key,
				this.value.apply(v, this.changeOps.get(change, key) as $D<AValue>),
			);
		}
		return this.valueOps.assignMap(value, change1);
	}

	override canApply(value: Mapping, change: DMapping | DRO<Mapping>): boolean {
		if (change === null || isReplaceOnly(change)) return true;
		for (const key of this.valueOps.keys(value)) {
			if (!this.changeOps.has(change, key)) continue;
			if (
				!this.value.canApply(
					this.valueOps.get(value, key),
					this.changeOps.get(change, key) as $D<AValue>,
				)
			) {
				return false;
			}
		}
		return true;
	}

	fromReplace(value: Mapping): DMapping | DRO<Mapping> {
		return makeReplaceOnly(value);
	}

	isReplace(change: DMapping | DRO<Mapping>): ReplaceOnly<Mapping> | null {
		if (isReplaceOnly(change)) {
			return change;
		}
		return null;
	}
	combine(
		a: DMapping | DRO<Mapping>,
		b: DMapping | DRO<Mapping>,
	): DMapping | DRO<Mapping> {
		if (a === null) {
			return b;
		}
		if (b === null) {
			return a;
		}
		if (isReplaceOnly(b)) {
			return b;
		}
		if (isReplaceOnly(a)) {
			return makeReplaceOnly(this.apply(getReplaceOnly(a), b));
		}
		let c: DMapping = a;
		for (const [key, dValue] of this.changeOps.entries(b)) {
			if (this.changeOps.has(c, key)) {
				c = this.changeOps.set(
					c,
					key,
					this.value.combine(this.changeOps.get(c, key), dValue),
				);
			} else {
				c = this.changeOps.set(c, key, dValue);
			}
		}
		return c;
	}
	isEmpty(change: DMapping | DRO<Mapping>): boolean {
		if (change === null) {
			return true;
		}
		if (isReplaceOnly(change)) {
			return false;
		}
		return this.changeOps.isEmpty(change);
	}

	project(keys: Iterable<Key>, change: DMapping | DRO<Mapping>): DMapping {
		const change1: Map<Key, AValue> = new Map();
		if (change === null || this.isEmpty(change)) {
			for (const key of keys) {
				change1.set(key, this.value.empty);
			}
			return this.changeOps.fromMap(change1);
		}

		if (isReplaceOnly(change)) {
			const repl = getReplaceOnly(change);

			for (const key of keys) {
				if (this.valueOps.has(repl, key)) {
					change1.set(
						key,
						this.value.fromReplace(this.valueOps.get(repl, key) as $T<AValue>),
					);
				} else {
					change1.set(key, this.value.empty);
				}
			}
			return this.changeOps.fromMap(change1);
		}

		for (const key of keys) {
			if (this.changeOps.has(change, key)) {
				change1.set(key, this.changeOps.get(change, key) as $D<AValue>);
			}
		}

		return this.changeOps.fromMap(change1);
	}

	override trim(change: DMapping | DRO<Mapping>): DMapping | DRO<Mapping> {
		if (change === null || isReplaceOnly(change)) {
			return change;
		}

		let allEmpty = true;
		const out: Map<Key, $D<AValue>> = new Map();
		for (const [key, dv] of this.changeOps.entries(change)) {
			const d1 = this.value.trim(dv);
			if (this.value.isEmpty(d1)) {
				continue;
			}
			allEmpty = false;
			out.set(key, d1);
		}
		return allEmpty ? null : this.changeOps.fromMap(out);
	}
}

/** An instance of `Apply` for instances of `ReadonlyMap` */
export class AMap<Key, AValue extends $A> extends BaseMapShaped<
	ReadonlyMap<Key, $T<AValue>>,
	ReadonlyMap<Key, $D<AValue>>,
	Key,
	AValue
> {
	constructor(value: AValue) {
		super(value, MapOps.getInstance(), MapOps.getInstance());
	}
}

export const mapping = <Key, AValue extends $A>(value: AValue) =>
	new AMap<Key, AValue>(value);
