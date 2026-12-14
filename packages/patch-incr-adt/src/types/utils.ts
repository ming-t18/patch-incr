export type IsAny<T> = boolean extends (T extends never ? true : false)
	? true
	: false;

/** For failed derivation checks. */
// biome-ignore lint/suspicious/noExplicitAny: intentional
export type NO_DERIVE = any & { readonly _NO_DERIVE?: true };

export type IsNoDerive<T> = IsAny<T>;

declare const RECURSIVE: unique symbol;
/** An `Apply` can extent `{ [RECURSIVE]?: true}` to avoid infinite recursion. */
export type RECURSIVE = typeof RECURSIVE;

/** Brand indicating an `Apply` is recursive and infinite recursion must be avoided for typeclass derivation. */
export type RecBrand = { readonly [RECURSIVE]?: true };

// biome-ignore lint/complexity/noBannedTypes: {} is used for no fields
export type RecBrandCond<T> = T extends RecBrand ? {} : { [RECURSIVE]?: true };

export type OmitRecursive<T extends {}> = {
	[k in keyof T]: [T[k]] extends [RecBrand] ? never : T[k];
};
