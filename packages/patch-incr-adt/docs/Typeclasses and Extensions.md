# Typeclasses and Extensions

We often want to "derive" typeclass implementations for the incremental types.

Typeclass derivations are often mechanical and require a TypeScript gymnastics
on the structure of the type to determine the derivation.

There's also a requirement to avoid loading the code for the typeclass if they are
not needed (tree-shaking).

After rounds of iteration, we have chosen to use TypeScript type augmentations
`declare module/export interface`.

## Examples of typeclass derivations

- Structural equality
- JSON schema or Standard Schema
- `fast-check` generator
- Modifying the shape of a type
- Incremental optics
