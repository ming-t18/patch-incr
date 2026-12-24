# Contracts Involving Dependent Types

It is important to capture these requirements if patch-based incremental computation is ever used in
a language with dependent types.

### The `canApply` and `canCombine` restriction for change-types

Given an `Apply<T, DT>`,
in general, not all change are applicable to all values and not all changes are composable with
all other changes. There are `canApply/canCombine` methods to test these.

The change-type `DT` forms a monoidoid (category) instead of a monoid.

To capture the entire contract, we will construct the helpers:

```typescript
// All changes `x : $T<A>`. Hom(X, -) in category theory
ChangeFrom<X extends $T<A>, A extends $A> 
  = exists dx: $D<A>. dx where A.canApply(X, dx)
ChangeTo<X extends $T<A>, A extends $A> 
  = exists x0: $T<A>, dx: $D<A>. dx where A.canApply(x0, dx) && A.apply(x0, dx) === X
ChangeComposable<D extends $D<A>, A extends $A> 
  = exists dx: $D<A>. dx where A.canCombine(D, dx)
// Hom(X, Y) in category theory
ChangeBetween<X, Y, A> 
  = exists dx: $D<A>. dx where A.apply(X, dx) === Y
```

```typescript
interface Apply<T, DT> {
  empty: forall x: T. ChangeFrom<x, this> & ChangeTo<x, this> & ChangeBetween<x, x, this>
  fromReplace: (value: T): forall x: T. ChangeFrom<x, this> & ChangeTo<value, this> & ChangeBetween<x, value, this>
  ...
}
```

### Incremental function application

The `forward` method of an incremental function `f: IF<A, B>` cannot take any pair `[a, b]: [$T<A>,  $T<B>]`:
The `b` must be the result of `f.evaluate(a)`.
This pair is called a pullback (`identity,B,f`) in category theory terms.

The updated contract for the `evaluate/forward` portion of `IF` would be (taking the `IF1` subtype only):

```typescript

interface IF1<A, B> {
  ...
  evaluate: (input: $T<A>) => $T<B>
  forward: (
    [input, output]: exists a: $T<A>, b : this.evaluate(a). [a, this.evaluate(a)], 
    change: ChangeFrom<input, A>
  ) => ChangeFrom<output, B>
}
```

Without dependent types, the interface `IF1` can be refined to:

```typescript
interface IF1<A, B> {
  ...
  evaluate: (input: $T<A>) => Forward<A, B>
}

/** 
 * The witness to `f.evaluate(input) = output` and the `forward` method.
 */
interface Forward<A, B> {
  input: $T<A>
  output: $T<B>
  /** 
   * Determines the incremental change on `output` given `f.evaluate(input)` being the `output` 
   * @param change `ChangeFrom<input, A>`
   * @returns `ChangeFrom<output, B>`
   */
  forward: (change: $D<A>) => $D<B>
}
```
