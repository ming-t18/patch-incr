import type { DRO, ReplaceOnly } from "@/types/replaceOnly";

export type { DRO, ReplaceOnly } from "@/types/replaceOnly";

export type Defined<T> = T extends undefined
	? never
	: T extends null
		? never
		: T;

export type Writable<T> = { [k in keyof T]: T[k] };

/**
 * Base error class for invalid `combine` or `apply` operations.
 * Examples: Union case mismatch, array index out of bounds.
 */
export class ApplyError extends Error {}

/**
 * Used for the change-type of `Apply<T, DT> : Monoid<DT>`.
 *
 * A partial monoid with `empty` being the identity element and `combine`
 * composing two elements (associative).
 *
 * IMPORTANT: `combine` is not defined for all pairs of `a, b`. The `canCombine`
 * determines if they can be combined.
 */
export interface Monoid<in out M> {
	/**
	 * An identity element of the monoid. Might not be the only identity element.
	 * Function model: Behaves like the identity function.
	 */
	readonly empty: M;
	/**
	 * The binary operator of the monoid.
	 *
	 * Function mode: Behaves like function composition
	 * @throws ApplyError for changes that cannot be combined.
	 */
	readonly combine: (a: M, b: M) => M;
	/**
	 * Determines of two changes can be combined without error.
	 *
	 * ## Properties
	 * - `canCombine(empty, a) = true`
	 * - `canCombine(a, empty) = true`
	 * - `canCombine(a, b) && canCombine(b, c) ==> canCombine(a, c)`
	 */
	readonly canCombine: (a: M, b: M) => boolean;
	/**
	 * Quickly determines if a change is empty on all inputs.
	 *
	 * Does not have to perform a deep analysis on the entire change.
	 *
	 * ## Properties
	 * `isEmpty(empty)` must be true.
	 * */
	readonly isEmpty: (value: M) => boolean;
}

export interface Group<in out M> extends Monoid<M> {
	readonly inverse: (a: M) => M;
}

/**
 * A partial monoid `DT` with a "replace"-change of type `T`.
 *
 * ## Properties
 *  - `combine(fromReplace(a), fromReplace(b)) = fromReplace(b)`
 *  - `isReplace(fromReplace(a)) = makeReplaceOnly(a)`
 */
export interface Change<in out T, in out DT> extends Monoid<DT> {
	/**
	 * Given a value `: T`, returns a change replacing the value into the
	 * replacement without .
	 */
	readonly fromReplace: (value: T) => DT;
	/**
	 * Determines if a change performs a replacement.
	 *
	 * @returns
	 *   - `null` if the change is not a replace-change
	 *   - A `ReplaceOnly` containing the replacement if the change is a replace-change
	 */
	readonly isReplace: (value: DT) => ReplaceOnly<T> | null;
}

export interface BaseApply<TypeTag extends string = string> {
	/**
	 * The type tag for an `Apply`.
	 *  - constant
	 *  - atomic
	 *  - record
	 *  - product
	 *  - union
	 *  - optional
	 *  - map
	 */
	// TODO remove this
	$type: TypeTag;
}

/** Like `Apply<T, DT>`, without the extension methods. */
export interface ApplyNoExts<in out T, in out DT = DRO<T>>
	extends Change<T, DT> {
	/**
	 * Object containing the related types of this instance of `Apply`,
	 * including the value and change types.
	 * Does not actually exist at runtime.
	 */
	readonly "~apply": {
		/** The value-type. */
		readonly value: T;
		/** The change-type. */
		readonly change: DT;
		/** Narrowed empty type when `isEmpty` is true. */
		readonly empty: DT;
		/** Narrowed replace type when `isReplace` is non-null. */
		readonly replace: DT;
		/** Narrowed internal change type when `isEmpty` is false and `isReplace` is null. */
		readonly internal: DT;
	};
	/** Determines the internal structure of this `Apply`. */
	readonly structure: ApplyStructure;
	/** Applies the patch on an object. */
	readonly apply: (value: T, change: DT) => T;
	/** Determines if the patch is applicable given a value. */
	readonly canApply: (value: T, change: DT) => boolean;

	/**
	 * Converts effectively-empty changes into `empty`.
	 *
	 * Determines if the change is effectively empty.
	 * If true, return `empty`, otherwise return the change itself.
	 *
	 * A typical implementation calls `trim` on the inner changes to
	 * determine if the entire change is effectively empty.
	 *
	 * ## Properties
	 * - `trim(empty) = empty`
	 * - `trim(a) = b ==> apply(x, a) = apply(x, b)`
	 */
	readonly trim: (change: DT) => DT;
}

/**
 * A change-type applier. Put interface augumentations into this type.
 *
 * ## Naming conventions
 * All subtypes of `Apply` should have their names start with `A`.
 *
 * ## Typeclasses and type augmentations
 * All type augmentations for `Apply<T, DT>` are placed into `Apply`.
 *
 * @see `$A` denotes `Apply` of `any` type parameters. `$A` often appear in
 * generic type constaints. Using that avoids type augmentations interfering
 * with type checking.
 *
 * @see `ApplyNoExts` for the methods.
 */
export interface Apply<in out T, in out DT = DRO<T>>
	extends ApplyNoExts<T, DT> {
	// intentionally empty.
}

/** An enum describing the structure of an `Apply` */
export enum ApplyStructure {
	/** The value-type is empty. (aka never, null) */
	Zero = "Zero",
	/** The value-type has only 1 element. (aka singleton, unit) */
	One = "One",
	/** The change-type has only zero or one elements. */
	Atomic = "Atomic",
	/**
	 * The change-type between any two values can have any number of elements.
	 * Also the default `ApplyStructure`.
	 */
	Complex = "Complex",
}

/**
 * A helper base class for instances of `Apply<T, DT>`.
 * Contains default implementations for `canCombine` and `trim`.
 *
 * ## Type augmentations
 * Do not place type augmentations here. Place them into `Apply` instead.
 */
export abstract class BaseApplyClass<T, DT, DTEmpty extends DT = DT> {
	constructor(
		readonly empty: DTEmpty,
		readonly structure = ApplyStructure.Complex,
	) {}

	// TODO remove this method
	getEmpty(): DTEmpty {
		return this.empty;
	}

	abstract canApply(_value: T, _change: DT): boolean;
	abstract combine(a: DT, b: DT): DT;

	canCombine(a: DT, b: DT): boolean {
		try {
			this.combine(a, b);
			return true;
		} catch {
			return false;
		}
	}

	trim(x: DT): DT {
		return x;
	}

	toString() {
		return `[${this.constructor.name}]`;
	}
}

// biome-ignore lint/suspicious/noExplicitAny: intentional
export type $A = ApplyNoExts<any, any>;
// biome-ignore lint/suspicious/noExplicitAny: intentional
export type $AOf<T> = Apply<T, any>;

export type $AUnknown = Apply<unknown, unknown>;

export type $T<A extends $A> = A["~apply"]["value"];

export type $D<A extends $A> = A["~apply"]["change"];

export type $Di<A extends $A> = A["~apply"]["internal"];
