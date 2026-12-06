import { BaseApplyClass } from "types";

/**
 * The `AIgnored` type is like the unit type (a set with only 1 member),
 * except it allows all values to be assigned to `$T<AIgnored> = unknown`.
 *
 * The `null` value is used as a default value and default change type.
 *
 * This type is used by some optics to derive a residual type where the input
 * itself can be used as the residual.
 *
 * The `AIgnored` type cannot exist in static typed languages because different types
 * (T vs. T with a particular field replaced with `AIgnored`) have different
 * representations.
 *
 * # Change type
 * The change type is `$D<AIgnored> = unkown`, and it's always treated as the empty change,
 * but never the replace change.
 *
 * ## Assignability
 * Every value is assignable to `$T<AIgnored>`. `$T<AIgnored>` is only assigned to
 * itself, `unknown` or `any`.
 *
 * `$D<AIgnored> = $T<AIgnored>`.
 *
 * ## Equality
 *
 * This type can be defined as an equivalence class between all TypeScript values.
 * For all `x, y : $T<AIgnored>`, `x = y`.
 *
 * ## Usage in optics
 *
 * Suppose we have a structural type:
 *
 * ```typescript
 * rec: ARecord<{
 *   id: AAtomic<number>,
 *   name: ARecord<{ first: AAtomic<string>, last: AAtomic<string> }>,
 * }
 * ```
 *
 * ### An isomorphism lens with `AUnit` in the residual
 * An isomorphism lens focusing on `name.last` would be:
 * ```typescript
 * nameLast : IIsoA<
 *   typeof rec,
 *   APair<
 *     AAtomic<string>, // focus
 *     ARecord<{ // residual
 *       id: AAtomic<number>,
 *       name: ARecord<{ first: AAtomic<string>, last: AUnit }>
 *     }>
 *   >
 * >
 * ```
 *
 * The residual type contains the rest of the record, with the focus replaced with `AUnit`.
 *
 * The reversible implementation of `nameLast` would be (in pseudo-Haskell):
 * ```haskell
 * -- forward
 * nameLast ({ id, name: { first, last } }) = (last, { id, name: { first, last: () } })
 * -- inverse
 * nameLast' (last, { id, name: { first, last: () }}) = ({ id, name: { first, last } })
 * ```
 *
 * ### An isomorphism lens with `AIgnored` in the residual
 * Instead of `AUnit`, we use `AIgnored`:
 * ```typescript
 * nameLast1 : IIsoA<
 *   typeof rec,
 *   APair<
 *     AAtomic<string>, // focus
 *     ARecord<{ // residual
 *       id: AAtomic<number>,
 *       name: ARecord<{ first: AAtomic<string>, last: AIgnored }>
 *     }>
 *   >
 * >
 * ```
 *
 * The implementation of `nameLast1` would be:
 * ```typescript
 * nameLast1 ({ id, name: { first, last } }) = (last, { id, name: { first, last } })
 * nameLast1' (last, { id, name: { first, last: _ignored } }) = { id, name: { first, last } }
 * ```
 *
 * Notice in `nameLast1`, `last : $T<AString>` is assigned into `last: $T<AIgnored>`.
 * Since the expression for the residual (rhs) is identical to the destructuring expression for
 * the input, we can pass in the `input` without destructuring it:
 * ```typescript
 * nameLast1 input = (input.name.last, input)
 * nameLast1' (last, { id, name: { first, last: _ignored } }) = { id, name: { first, last } }
 * ```
 *
 * The inverse function would be:
 */
export class AIgnored extends BaseApplyClass<unknown, unknown> {
	declare readonly "~apply": {
		readonly value: unknown;
		readonly change: unknown;
		readonly empty: unknown;
		readonly replace: never;
		readonly internal: never;
	};
	readonly $type = "ignored";
	constructor() {
		super(null);
	}

	apply = (_v: unknown, _d: unknown) => null;
	canApply = (_v: unknown, _d: unknown) => true;
	fromReplace = (_: unknown) => null;
	isReplace = (_: unknown) => null;
	combine = (_a: unknown, _b: unknown) => null;
	isEmpty = (_: unknown): boolean => true;
}

const _INSTANCE = new AIgnored();

export const ignored = (): AIgnored => _INSTANCE;
