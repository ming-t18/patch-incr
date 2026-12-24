# Existential Types

In an existential type `exists X. F(X)` where `F(X)` is a type expression depending on `X`,
a particular value `e : exists X. F(X)` assumes a particular instantiation of `X` while
providing a value of type `F(X)`.

The runtime representation of `exists X. F(X)` might or might not contain the runtime representation
of `X`.

For `exists X. F(X)` for `X : $A` (`X` is an incremental type),
if the runtime representation is a pair `(X, F(X))` (`exists X: $A. APair<AAtomic<X>, F<X>>`), we call this
existential type a Sigma type.

## Representation

Our representation of existential types sacrifices type safety for boilerplate reduction.

Existential types are represented in this TypeScript library by putting `any` or `any`-containg
base types such as `$A`. There are no wrapper types for existential types.

To accurately represent `F<X>`, we need to encode higher-kinded types in TypeScript.

In Java generics, existential types of generic parameters can be represented the wildcard `?` (
for example, `Apply<?, ?>`).

## Unwrapping an existential type

If we have a function `forall X. F(X) -> Y`, or `<X>(value: F<X>): Y`, we can eliminate an existential
type `exists X. F(X)` in a type-safe way.

```typescript
elimExists_F: <Y>(value: exists X. F(X), func: <X>(input: F(X)) => Y) => Y
elimSigma_F: <Y>(value: exists X. F(X), func: <X>(witness: X, input: F(X)) => Y) => Y
```

## Incremental existential types

If the existential type is over an `$A`, the change-type needs the `$A` as well.

Then the existential type can be analyzed as a union with a discrimant.

The change-type need to take the discrimant into account as well in the representation
and applicability.

`exists X : $A. F(X) = [X1, F(X1)] | [X2, F(X2)] | [X3, F(X3)] | ...`

## Examples in `patch-incr-adt`

### The base type of `Apply`, `$A`

The `$A` is an existential type of `exists T, DT: Apply<T, DT>`. The `T, DT` do not have runtime
representations.

### Incremental functions `IF<A, B>`

The generic type for incremental functions, `IF<A, B>` omits the residual type `R`. The subtype
`IFR<A, B, R>` is an incremental function with a residual type `R`. Given an `IFR`, the runtime
representation of the incremental type `R` is part of the `output` type.

The type-safe way to eliminate an `IF<A, B>` taking the residual into account is:

```
elimSigma_IF: <A extends $A, B extends $A, Y>(
  value: IF<A, B>, func: <R extends $A>(residual: R, input: IF<A, B, R>) => Y
) => Y
```

In a curried function, the right-hand partial application
`papply<...>(func: IF<APair<A, C>, B>, ctx: C, typeC: C)` is represented by the Sigma
type `exists C: $A. APair<AAtomic<C>, APair<AAtomic<IF<APair<A, C>, B>>, C>>`.

To avoid a wrapper type, all existential type parameters are replaced with `$A`:

`APair<AAtomic<$A>, APair<AAtomic<IF<APair<A, $A>, B>>, $A>>`.
