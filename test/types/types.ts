// Checked by `tsc`, never run: lines marked `@ts-expect-error` must not
// compile, all others must.

import chai = require("chai");
import chaiImmutable = require("chai-immutable");

chai.use(chaiImmutable);

const { assert, expect } = chai;

// The types do not depend on Immutable's own types, which differ across
// Immutable versions (and those of Immutable 3 do not compile with recent
// TypeScript), so stand-ins are enough here.
declare function List(...values: number[]): { size: number } & Iterable<number>;
declare function Map(values: object): { size: number };
const list = List(1, 2, 3);

expect(list).to.be.immutable;
expect([1, 2, 3]).to.not.be.immutable;
expect(list).to.have.immutableType("List");
expect(2).to.be.oneOf(List(1, 2, 3), "message");
expect(2).to.be.oneOf([1, 2, 3]);
expect(list).to.not.have.immutableType("List", "message");
expect(list).to.equal(List(1, 2, 3));
expect(list).to.equal(List(1, 2, 3), "message");
expect(list).to.referenceEqual(list);
expect(list).to.not.referenceEqual(List(1, 2, 3), "message");
expect(list).to.include(2, "message");
expect(Map({ a: 1 })).to.have.property("a", 1, "message");
expect(list).to.have.size(3);
expect(list).to.have.size(3, "message");
expect(list).to.have.sizeOf(3, "message");
expect(list).to.have.size.least(1);
expect(list).to.have.size.within(1, 5, "message");

assert.equal(list, List(1, 2, 3), "message");
assert.referenceEqual(list, list, "message");
assert.notReferenceEqual(list, List(1, 2, 3), "message");
assert.sizeOf(list, 3, "message");
assert.isImmutable(list, "message");
assert.isNotImmutable([1, 2, 3], "message");
assert.oneOf(2, List(1, 2, 3), "message");
assert.oneOf(2, [1, 2, 3]);
assert.immutableTypeOf(list, "List", "message");
assert.notImmutableTypeOf(list, "Map", "message");

// @ts-expect-error `immutable` is a property, not a method
expect(list).to.be.immutable();
// @ts-expect-error Types are Immutable's type names
expect(list).to.have.immutableType("list");
// @ts-expect-error A type is required
assert.immutableTypeOf(list);
// @ts-expect-error The list of members is required
expect(2).to.be.oneOf();
// @ts-expect-error A size is a number
expect(list).to.have.size("3");
// @ts-expect-error A size is required
assert.sizeOf(list);
// @ts-expect-error A value to compare is required
expect(list).to.referenceEqual();
