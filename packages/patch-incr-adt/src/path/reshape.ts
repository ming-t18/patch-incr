import { type $A, type $D, type $T, type Apply, BaseApplyClass } from "types";
import { AArray, AArrayStack } from "@/array";
import type { KeyOfShape, KInner } from "@/derive";
import { AOptional } from "@/optional";
import type { Reshape, ReshapeAtKey } from "@/path/reshapeUtils";
import { ARecord } from "@/record";
import { ATaggedUnion } from "@/union/tagged";

export interface HasReshapeInner<A extends $A> {
	reshapeInner<A1 extends $A>(inner: A1): ReshapeAtKey<A, KInner, A1>;
}

export interface HasReshape<A extends $A> {
	reshape<
		Shape1 extends object,
		Key1 extends KeyOfShape<Shape1> = KeyOfShape<Shape1>,
	>(shape1: Shape1): Reshape<A, Shape1, Key1>;
}

declare module "@/array" {
	export interface AArray<A extends $A> {
		reshapeInner: <A1 extends $A>(inner: A1) => ReshapeAtKey<this, KInner, A1>;
	}
	export interface AArrayStack<A extends Apply<T, DT>, T = $T<A>, DT = $D<A>> {
		reshapeInner: <A1 extends $A>(inner: A1) => ReshapeAtKey<this, KInner, A1>;
	}
}

declare module "@/optional" {
	export interface AOptional<A extends $A> {
		reshapeInner: <A1 extends $A>(inner: A1) => ReshapeAtKey<this, KInner, A1>;
	}
}

declare module "@/record" {
	export interface ARecord<
		Map extends Record<Key, $A>,
		Key extends keyof Map = keyof Map,
	> {
		reshape<
			Shape1 extends object,
			Key1 extends KeyOfShape<Shape1> = KeyOfShape<Shape1>,
		>(shape1: Shape1): Reshape<this, Shape1, Key1>;
	}
}

declare module "@/union/tagged" {
	export interface ATaggedUnion<
		Shape extends Record<Key, $A>,
		Key extends (string | symbol) & keyof Shape = (string | symbol) &
			keyof Shape,
	> {
		reshape<
			Shape1 extends object,
			Key1 extends KeyOfShape<Shape1> = KeyOfShape<Shape1>,
		>(shape1: Shape1): Reshape<this, Shape1, Key1>;
	}
}

// @ts-expect-error Unable to declare for BaseApplyClass
BaseApplyClass.prototype.reshapeInner = function (this) {
	throw new TypeError(
		`reshapeInner: not implemented for: ${this.constructor.name}`,
	);
};

// @ts-expect-error Unable to declare for BaseApplyClass
BaseApplyClass.prototype.reshape = function (this) {
	throw new TypeError(
		`reshapeAtKey: not implemented for: ${this.constructor.name}`,
	);
};

AArray.prototype.reshapeInner = (inner) => new AArray(inner);
AArrayStack.prototype.reshapeInner = (inner) => new AArrayStack(inner);
AOptional.prototype.reshapeInner = (inner) => new AOptional(inner);

// @ts-expect-error Don't want to write out the generics
ARecord.prototype.reshape = (shape) => new ARecord(shape);
// @ts-expect-error Don't want to write out the generics
ATaggedUnion.prototype.reshape = (shape) => new ATaggedUnion(shape);
