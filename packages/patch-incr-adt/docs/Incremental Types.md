# Incremental Types

In the `patch-incr-adt` library, types with incremental types are represented in
the runtime through a schema-like API design.

An incremental type is represented as an instance of `Apply<T, DT>` where `T`
is the type and `DT` is type of incremental changes, or the change-type.

Like schema libraries, `$T` and `$D` can be used to infer the corresponding
`T` and `DT` given a schema.

```typescript
const a = pair(atomic<number>(), atomic<string>());
const value: $T<typeof a> = [2, "string"];
const dValue: $D<typeof a> = [
	/* value[0] = 5 */ makeReplaceOnly(5),
	/* no change on value[1] */ null,
];
```

Unlike schema libraries, this library does not provide parsing and validation.

## Incremental changes

Incremental changes `DT` made on type `T` can be modeled as a restricted and
representable form of functions `T -> T`.

An instance of `Apply<T, DT>` holds this model.

- Identity element: `apply.empty`
- Composition: `apply.compose(a, b)`
- Replace: `apply.replace(x)`

`apply` and `compose` are not defined on all values. For example, union types
have their changes requiring a particular case, and array types require the
input array to have a minimum length.

The `canApply(x, dx)` determines if `dx` can be applied on `x`, while
`canCombine(dx1, dx2)` determines if `dx1` and `dx2` can be combined.

The `empty` is a value representing the empty change, and it is applicable for
all values.

The `fromReplace(x: T)` constructs a change performing a replacement into `x`,
and it is applicable for all values.

## Truncation

Truncation is the removal of internal changes. Suppose we have `A : Apply<T, DT>`.
The truncation `|A| : Apply<T, DRO<DT>>` is `A` with the change-type being atomic.

## Composability of incremental types

Incremental types are composable through the machinery of algebraic data types.

To make all data types expressible, we need to support the following forms of composability:

- Zero and unit: `0, 1`
- Pair: `A * B`
- Either: `A + B`
- Recursion: `N = 1 + 1 * N, L(T) = 1 + T * L(T)`, etc.

To make incremental types practical, there is a system of creating incremental types using
familar TypeScript constructs such as arrays, unions, records and tuples.

## Product types

- Record
- Tuple

The pair `APair<A, B>` is a special case of `Tuple`.

### Truncated products

A product type `|A| * B` with a particular member `A` being **truncated** means
the change-type `|A| * B` contains no internal changes of `A`.

The truncated product appears in the representation of function currying.

## Union types

- Untagged union
- Tagged union
- [Existential type](./Existential Types.md)

## Mapping types

A mapping type is like a product type, except all members have the same type.

Mappings are often represented through JavaScript objects, `Map`, binary search trees or functions.

In a total mapping, the corresponding value is always present given a key.
In a partial mapping, the corresponding value might be absent.

- Total mapping
  - Finite key: `Record<K, V>`, `Map<K, V>`, etc.
  - Infinite key: `(key: K) => V`
- Partial mapping
  - Finite key: `Partial<Record<K, V>>`, `Map<K, V>`, etc.
  - Infinite key: `(key: K) => Option<V>`

## Array types
