"use strict";

// From http://stackoverflow.com/a/728694
function clone(obj) {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  const copy = obj.constructor();
  for (const attr in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, attr)) {
      copy[attr] = obj[attr];
    }
  }
  return copy;
}

const fs = require("node:fs");
const path = require("node:path");
const chai = require("chai");
const Immutable = require("immutable");
const chaiImmutable = require("chai-immutable");

chai.use(chaiImmutable);

const clonedImmutable = clone(Immutable);

const { assert, expect } = chai;
const { List, Map, Set, Stack } = Immutable;

/**
 * Test helper to check that a given function (wrapping the assertion) will
 * fail.
 */
function fail(fn, msg) {
  if (msg) {
    expect(fn).to.throw(chai.AssertionError, msg);
  } else {
    expect(fn).to.throw(chai.AssertionError);
  }
}

/**
 * Test helper to run a function with Chai's truncation of long values in
 * failure messages turned off, as users do to see full values.
 */
function withoutTruncation(fn) {
  const { truncateThreshold } = chai.config;
  chai.config.truncateThreshold = 0;
  try {
    fn();
  } finally {
    chai.config.truncateThreshold = truncateThreshold;
  }
}

describe("chai-immutable", function () {
  const list3 = List.of(1, 2, 3);
  const deepMap = Map({ foo: "bar", list: List.of(1, 2, 3) });
  const sameDeepMap = Map({ foo: "bar", list: List.of(1, 2, 3) });
  const differentDeepMap = Map({ foo: "bar", list: List.of(42) });
  const clonedImmutableList = clonedImmutable.List.of(1, 2, 3);

  describe("BDD interface", function () {
    describe("empty property", function () {
      it("should pass given an empty collection", function () {
        expect(List()).to.be.empty;
      });

      it("should pass using `not` given a non-empty collection", function () {
        expect(list3).to.not.be.empty;
      });

      it("should not affect the original assertions", function () {
        expect([]).to.be.empty;
        expect("").to.be.empty;
        expect({}).to.be.empty;
      });

      it("should fail given a non-empty collection", function () {
        fail(
          () => expect(list3).to.be.empty,
          "expected List [ 1, 2, 3 ] to be empty but got size 3",
        );
      });

      it("should fail using `not` given an empty collection", function () {
        fail(
          () => expect(List()).to.not.be.empty,
          "expected List [] to not be empty",
        );
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutable.List()).to.be.empty;
      });

      it("should work given a lazy Seq of unknown size", function () {
        const lazy = Immutable.Seq([1, 2, 3]).filter((x) => x > 2);
        expect(lazy.size).to.be.undefined;

        expect(lazy).to.not.be.empty;
        expect(lazy.filter((x) => x > 5)).to.be.empty;
        fail(() => expect(lazy).to.be.empty, "expected Seq [ 3 ] to be empty");
      });

      it("should work given an infinite lazy Seq of unknown size", function () {
        const infinite = Immutable.Range(0, Infinity).filter((x) => x > 5);
        expect(infinite.size).to.be.undefined;

        expect(infinite).to.not.be.empty;
      });
    });

    describe("immutable property", function () {
      it("should pass given Immutable collections and records", function () {
        const FooRecord = Immutable.Record({ a: 1 });

        expect(List()).to.be.immutable;
        expect(list3).to.be.immutable;
        expect(Map({ a: 1 })).to.be.immutable;
        expect(Immutable.OrderedMap({ a: 1 })).to.be.immutable;
        expect(Set([1])).to.be.immutable;
        expect(Stack([1])).to.be.immutable;
        expect(Immutable.Seq([1, 2])).to.be.immutable;
        expect(deepMap).to.be.immutable;
        expect(new FooRecord()).to.be.immutable;
      });

      it("should pass using `not` given values that are not Immutable", function () {
        expect([1, 2, 3]).to.not.be.immutable;
        expect({ a: 1 }).to.not.be.immutable;
        expect(Object.freeze({ a: 1 })).to.not.be.immutable;
        expect("foo").to.not.be.immutable;
        expect(42).to.not.be.immutable;
        expect(null).to.not.be.immutable;
        expect(undefined).to.not.be.immutable;
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutableList).to.be.immutable;
      });

      it("should fail given a value that is not Immutable", function () {
        fail(
          () => expect([1, 2, 3]).to.be.immutable,
          "expected [ 1, 2, 3 ] to be immutable",
        );
      });

      it("should fail using `not` given an Immutable value", function () {
        fail(
          () => expect(list3).to.not.be.immutable,
          "expected List [ 1, 2, 3 ] to not be immutable",
        );
      });
    });

    describe("immutableType method", function () {
      const FooRecord = Immutable.Record({ a: 1 });

      it("should pass given a value of the given type", function () {
        expect(list3).to.have.immutableType("List");
        expect(Map({ a: 1 })).to.have.immutableType("Map");
        expect(Immutable.OrderedMap({ a: 1 })).to.have.immutableType(
          "OrderedMap",
        );
        expect(Set([1])).to.have.immutableType("Set");
        expect(Immutable.OrderedSet([1])).to.have.immutableType("OrderedSet");
        expect(Stack([1])).to.have.immutableType("Stack");
        expect(Immutable.Seq([1, 2])).to.have.immutableType("Seq");
        expect(Immutable.Range(0, 3)).to.have.immutableType("Seq");
        expect(new FooRecord()).to.have.immutableType("Record");
      });

      it("should pass given an ordered collection and its unordered type", function () {
        expect(Immutable.OrderedMap({ a: 1 })).to.have.immutableType("Map");
        expect(Immutable.OrderedSet([1])).to.have.immutableType("Set");
      });

      it("should pass using `not` given a value of another type", function () {
        expect(Map({ a: 1 })).to.not.have.immutableType("List");
        expect(Map({ a: 1 })).to.not.have.immutableType("OrderedMap");
        expect(Set([1])).to.not.have.immutableType("OrderedSet");
        expect(list3).to.not.have.immutableType("Seq");
        expect(list3.toSeq()).to.not.have.immutableType("List");
        expect(new FooRecord()).to.not.have.immutableType("Map");
        expect(Map({ a: 1 })).to.not.have.immutableType("Record");
      });

      it("should pass using `not` given values that are not Immutable", function () {
        expect([1, 2, 3]).to.not.have.immutableType("List");
        expect(new globalThis.Map([["a", 1]])).to.not.have.immutableType("Map");
        expect(new globalThis.Set([1])).to.not.have.immutableType("Set");
        expect({ a: 1 }).to.not.have.immutableType("Record");
        expect(null).to.not.have.immutableType("List");
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutableList).to.have.immutableType("List");
        expect(clonedImmutableList).to.not.have.immutableType("Map");
      });

      it("should fail given a value of another type", function () {
        fail(
          () => expect(Map({ a: 1 })).to.have.immutableType("List"),
          'expected Map { "a": 1 } to be an Immutable List',
        );
      });

      it("should fail given a value that is not Immutable", function () {
        fail(
          () => expect([1, 2, 3]).to.have.immutableType("List"),
          "expected [ 1, 2, 3 ] to be an Immutable List",
        );
      });

      it("should fail using `not` given a value of the given type", function () {
        fail(
          () => expect(list3).to.not.have.immutableType("List"),
          "expected List [ 1, 2, 3 ] to not be an Immutable List",
        );
      });

      it("should fail with a custom message", function () {
        fail(
          () => expect(list3).to.have.immutableType("Map", "oops"),
          "oops: expected List [ 1, 2, 3 ] to be an Immutable Map",
        );
      });

      it("should throw given an unknown type", function () {
        expect(() => expect(list3).to.have.immutableType("list")).to.throw(
          TypeError,
          "'list' is not an Immutable type, expected one of: List, Map, OrderedMap, Set, OrderedSet, Stack, Seq, Record",
        );
        expect(() =>
          expect(list3).to.not.have.immutableType("toString"),
        ).to.throw(TypeError);
        expect(() => expect(list3).to.have.immutableType()).to.throw(TypeError);
      });

      it("should accept the types its TypeScript declarations list", function () {
        const declarations = fs.readFileSync(
          path.join(__dirname, "..", "chai-immutable.d.ts"),
          "utf8",
        );
        const union = /type ImmutableTypeName =([^;]+);/.exec(declarations)[1];
        const declared = Array.from(
          union.matchAll(/"(\w+)"/g),
          (match) => match[1],
        );

        // The error for an unknown type lists the types the plugin accepts
        let error;
        try {
          expect(list3).to.have.immutableType("?");
        } catch (caught) {
          error = caught;
        }
        const accepted = /expected one of: (.+)$/
          .exec(error.message)[1]
          .split(", ");

        expect(declared).to.have.members(accepted);
      });
    });

    describe("equal method", function () {
      it("should pass given equal values", function () {
        expect(list3).to.equal(List.of(1, 2, 3));
      });

      it("should pass using `not` given different values", function () {
        expect(list3).to.not.equal(List());
      });

      it("aliases of equal should also work", function () {
        expect(list3).to.equal(List.of(1, 2, 3));
        expect(list3).to.not.equal(List());
        expect(list3).to.equals(List.of(1, 2, 3));
        expect(list3).to.not.equals(List());
        expect(list3).to.eq(List.of(1, 2, 3));
        expect(list3).to.not.eq(List());
        expect(list3).to.eql(List.of(1, 2, 3));
        expect(list3).to.eqls(List.of(1, 2, 3));
        expect(list3).to.not.eql(List());
        expect(list3).to.not.eqls(List());
        expect(list3).to.deep.equal(List.of(1, 2, 3));
        expect(list3).to.not.deep.equal(List());
      });

      it("should not affect the original assertions", function () {
        expect("hello").to.equal("hello");
        expect(42).to.equal(42);
        expect(1).to.not.equal(true);
        expect({ foo: "bar" }).to.not.equal({ foo: "bar" });
        expect({ foo: "bar" }).to.deep.equal({ foo: "bar" });
      });

      it("should pass given deeply equal values", function () {
        expect(deepMap).to.equal(sameDeepMap);
        expect(deepMap).to.equals(sameDeepMap);
        expect(deepMap).to.eq(sameDeepMap);
        expect(deepMap).to.eql(sameDeepMap);
        expect(deepMap).to.eqls(sameDeepMap);
        expect(deepMap).to.deep.equal(sameDeepMap);
      });

      it("should pass using `not` given deeply different values", function () {
        expect(deepMap).to.not.equal(differentDeepMap);
        expect(deepMap).to.not.equals(differentDeepMap);
        expect(deepMap).to.not.eq(differentDeepMap);
        expect(deepMap).to.not.eql(differentDeepMap);
        expect(deepMap).to.not.eqls(differentDeepMap);
        expect(deepMap).to.not.deep.equal(differentDeepMap);
      });

      it("should pass using `not` given a non-Immutable value", function () {
        expect([]).to.not.equal(List());
      });

      // See https://github.com/astorije/chai-immutable/issues/7
      it("should display a helpful failure output on big objects", function () {
        const actual = Map({ foo: "foo foo foo foo foo foo foo foo" });
        const expected = Map({ bar: "bar bar bar bar bar bar bar bar" });
        // AssertionError: expected Map { "foo": "foo foo foo foo foo foo fo… to
        // equal Map { "bar": "bar bar bar bar bar bar ba…
        // + expected - actual
        //
        //  {
        // -  "foo": "foo foo foo foo foo foo foo foo"
        // +  "bar": "bar bar bar bar bar bar bar bar"
        //  }
        fail(
          () => expect(actual).to.equal(expected),
          'expected Map { "foo": "foo foo foo foo foo foo fo… to equal Map { "bar": "bar bar bar bar bar bar ba…',
        );

        withoutTruncation(() => {
          fail(
            () => expect(actual).to.equal(expected),
            'expected Map { "foo": "foo foo foo foo foo foo foo foo" } to equal Map { "bar": "bar bar bar bar bar bar bar bar" }',
          );
        });
      });

      // See https://github.com/astorije/chai-immutable/issues/37
      it("should show the type of values in failure messages", function () {
        const FooRecord = Immutable.Record({ a: 1, b: 2 }, "Foo");

        fail(
          () => expect(List([1, 2])).to.equal(Set([1, 2])),
          "expected List [ 1, 2 ] to equal Set { 1, 2 }",
        );

        // Immutable 3 considers a Record equal to a Map with the same values
        if (!Immutable.is(new FooRecord(), Map({ a: 1, b: 2 }))) {
          fail(
            () => expect(new FooRecord()).to.equal(Map({ a: 1, b: 2 })),
            'expected Foo { a: 1, b: 2 } to equal Map { "a": 1, "b": 2 }',
          );
        }
      });

      it("should fail given an expected value that is not Immutable", function () {
        fail(
          () => expect(list3).to.equal([1, 2, 3]),
          "expected List [ 1, 2, 3 ] to equal [ 1, 2, 3 ]",
        );
        fail(
          () => expect(list3).to.equal("foo"),
          "expected List [ 1, 2, 3 ] to equal 'foo'",
        );
      });

      it("should fail given a non-Immutable value", function () {
        fail(() => expect([]).to.equal(List()));
      });

      it("should fail given different values", function () {
        fail(() => expect(list3).to.equal(List()));
      });

      it("should fail using `not` given equal values", function () {
        fail(() => expect(list3).to.not.equal(List.of(1, 2, 3)));
      });

      it("should fail given deeply different values", function () {
        fail(() => expect(deepMap).to.equal(differentDeepMap));
        fail(() => expect(deepMap).to.equals(differentDeepMap));
        fail(() => expect(deepMap).to.eq(differentDeepMap));
        fail(() => expect(deepMap).to.eql(differentDeepMap));
        fail(() => expect(deepMap).to.eqls(differentDeepMap));
        fail(() => expect(deepMap).to.deep.equal(differentDeepMap));
      });

      it("should fail using `not` given deeply equal values", function () {
        fail(() => expect(deepMap).to.not.equal(sameDeepMap));
        fail(() => expect(deepMap).to.not.equals(sameDeepMap));
        fail(() => expect(deepMap).to.not.eq(sameDeepMap));
        fail(() => expect(deepMap).to.not.eql(sameDeepMap));
        fail(() => expect(deepMap).to.not.eqls(sameDeepMap));
        fail(() => expect(deepMap).to.not.deep.equal(sameDeepMap));
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutableList).to.equal(List.of(1, 2, 3));
      });
    });

    describe("referenceEqual method", function () {
      it("should pass for equal references", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = list1;

        expect(list1).to.referenceEqual(list2);
      });

      it("should not pass for different immutable collections with equal values", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = List.of(1, 2, 3);

        expect(list1).to.not.referenceEqual(list2);
      });

      it("should fail for different immutable collections with equal values", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = List.of(1, 2, 3);

        fail(
          () => expect(list1).to.referenceEqual(list2),
          "expected List [ 1, 2, 3 ] reference to equal List [ 1, 2, 3 ]",
        );
      });

      it("should fail using `not` for equal references", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = list1;

        fail(
          () => expect(list1).to.not.referenceEqual(list2),
          "expected List [ 1, 2, 3 ] reference to not equal List [ 1, 2, 3 ]",
        );
      });

      it("should fail given an expected value that is not Immutable", function () {
        fail(
          () => expect(list3).to.referenceEqual("foo"),
          "expected List [ 1, 2, 3 ] reference to equal 'foo'",
        );
      });
    });

    describe("include method", function () {
      it("should pass given an existing value", function () {
        expect(List([1, 2, 3])).to.include(2);
        expect(List([1, 2, 3])).to.deep.include(2);
      });

      it("should pass using `not` given an inexisting value", function () {
        expect(List([1, 2, 3])).to.not.include(42);
        expect(List([1, 2, 3])).to.not.deep.include(42);
      });

      it("should chain and pass given an existing key", function () {
        expect(Map({ foo: "bar", hello: "world" })).to.include.keys("foo");
        expect(Map({ foo: "bar", hello: "world" })).to.deep.include.keys("foo");
      });

      it("should chain and pass using `not` given an inexisting key", function () {
        expect(Map({ foo: "bar", hello: "world" })).to.not.include.keys(
          "not-foo",
        );
        expect(Map({ foo: "bar", hello: "world" })).to.not.deep.include.keys(
          "not-foo",
        );
      });

      it("aliases of include should also work", function () {
        expect(List([1, 2, 3])).contain(2);
        expect(List([1, 2, 3])).not.contain(42);
        expect(List([1, 2, 3])).contains(2);
        expect(List([1, 2, 3])).not.contains(42);
        expect(List([1, 2, 3])).includes(2);
        expect(List([1, 2, 3])).not.includes(42);
      });

      it("should not affect the original assertions", function () {
        expect([1, 2, 3]).to.include(2);
        expect([1, 2, 3]).to.deep.include(2);
        expect("foobar").to.contain("foo");
        expect("foobar").to.deep.contain("foo");
        expect({ foo: "bar", hello: "world" }).to.include.keys("foo");
        expect({ foo: "bar", hello: "world" }).to.deep.include.keys("foo");
      });

      it("should show the collection in failure messages", function () {
        fail(
          () => expect(list3).to.include(4),
          "expected List [ 1, 2, 3 ] to include 4",
        );
        fail(
          () => expect(list3).to.not.include(2),
          "expected List [ 1, 2, 3 ] to not include 2",
        );
      });

      it("should not show a diff on failure, like Chai", function () {
        let error;
        try {
          expect(list3).to.include(4);
        } catch (caught) {
          error = caught;
        }

        expect(error.showDiff).to.be.false;
      });

      // See https://github.com/astorije/chai-immutable/issues/7
      it("should display a helpful failure output on big objects", function () {
        const lengthyMap = Map({ foo: "foo foo foo foo foo foo foo foo " });

        // Chai shortens long values, but the collection stays readable
        fail(
          () => expect(lengthyMap).to.include("not-foo"),
          /expected Map \{ "foo": "foo foo/,
        );
        fail(
          () => expect(lengthyMap).to.deep.include("not-foo"),
          /expected Map \{ "foo": "foo foo/,
        );

        withoutTruncation(() => {
          fail(() => expect(lengthyMap).to.include("not-foo"), /(foo ){8}/);
          fail(
            () => expect(lengthyMap).to.deep.include("not-foo"),
            /(foo ){8}/,
          );
        });
      });

      it("should fail given an inexisting value", function () {
        fail(() => expect(List([1, 2, 3])).to.include(42));
        fail(() => expect(List([1, 2, 3])).to.deep.include(42));
      });

      it("should fail using `not` given an existing value", function () {
        fail(() => expect(List([1, 2, 3])).not.to.include(2));
        fail(() => expect(List([1, 2, 3])).not.to.deep.include(2));
      });

      it("should chain and fail given an inexisting key", function () {
        fail(() =>
          expect(Map({ foo: "bar", hello: "world" })).to.include.keys(
            "not-foo",
          ),
        );
        fail(() =>
          expect(Map({ foo: "bar", hello: "world" })).to.deep.include.keys(
            "not-foo",
          ),
        );
      });

      it("should chain and fail using `not` given an existing key", function () {
        fail(() =>
          expect(Map({ foo: "bar", hello: "world" })).to.not.include.keys(
            "foo",
          ),
        );
        fail(() =>
          expect(Map({ foo: "bar", hello: "world" })).to.not.deep.include.keys(
            "foo",
          ),
        );
      });
    });

    // Chai has `containSubset` since version 5.2, and CI also runs the tests
    // with earlier versions
    if (typeof assert.containsSubset === "function") {
      // eslint-disable-next-line mocha/no-conditional-tests
      describe("containSubset method", function () {
        const map = Map({ a: 1, b: 2 });

        it("should accept an immutable collection as target", function () {
          expect(map).to.containSubset({ a: 1 });
          expect(List.of(1, 2, 3)).to.containSubset([3, 1]);
          expect(new (Immutable.Record({ a: 1, b: 2 }))()).to.containSubset({
            a: 1,
          });
        });

        it("should accept an immutable collection as subset", function () {
          expect(map).to.containSubset(Map({ a: 1 }));
          expect({ a: 1, b: 2 }).to.containSubset(Map({ a: 1 }));
        });

        it("should accept immutable collections inside values", function () {
          expect({ list: List.of(1, 2), b: 2 }).to.containSubset({
            list: List.of(1, 2),
          });
          expect([{ list: List.of(1, 2) }]).to.containSubset([
            { list: [1, 2] },
          ]);
          expect(Map({ list: List.of(1, 2) })).to.containSubset({
            list: [1, 2],
          });

          const withoutPrototype = Object.create(null);
          withoutPrototype.list = List.of(1, 2);
          expect(withoutPrototype).to.containSubset({ list: [1, 2] });
        });

        it("should accept values that contain themselves", function () {
          const value = { list: List.of(1, 2) };
          value.self = value;
          expect(value).to.containSubset({ list: [1, 2] });
        });

        it("should keep the functions of the subset", function () {
          expect(map).to.containSubset({ a: (a) => a > 0 });
        });

        it("should pass using `not` given a value not in the target", function () {
          expect(map).to.not.containSubset({ c: 3 });
          expect({ list: List.of(1, 2) }).to.not.containSubset({
            list: List.of(3),
          });
        });

        it("should fail given a value not in the target", function () {
          fail(
            () => expect(map).to.containSubset({ c: 3 }),
            "expected { a: 1, b: 2 } to contain subset { c: 3 }",
          );
        });

        it("should fail using `not` given a value in the target", function () {
          fail(() => expect(map).to.not.containSubset({ a: 1 }));
        });

        it("should keep the target for the rest of the chain", function () {
          expect(map).to.containSubset({ a: 1 }).and.to.be.immutable;
        });

        it("should not affect the original assertion", function () {
          const date = new Date(0);
          expect({ a: 1, b: [2, 3], date }).to.containSubset({
            b: [3],
            date: new Date(0),
          });
          fail(() => expect({ a: 1 }).to.containSubset({ a: 2 }));
        });

        it("should work with the assert interface", function () {
          assert.containsSubset(map, { a: 1 });
          assert.containSubset(map, Map({ a: 1 }));
          assert.doesNotContainSubset(map, { c: 3 });
          fail(() => assert.containsSubset(map, { c: 3 }, "oops"), /^oops: /);
        });
      });
    }

    describe("keys method", function () {
      const obj = { x: 1, y: 2 };
      const map = Map(obj);

      it("should pass given an existing key", function () {
        expect(Map({ x: 1 })).to.have.key("x");
        expect(Map({ x: 1 })).to.have.deep.key("x");
      });

      it("should pass using `not` given an inexisting key", function () {
        expect(map).to.not.have.key("z");
        expect(map).to.not.have.deep.key("z");
      });

      it("should pass given multiple existing keys", function () {
        expect(map).to.have.keys("x", "y");
        expect(map).to.have.deep.keys("x", "y");
      });

      it("should pass using `not` given multiple inexisting keys", function () {
        expect(map).to.not.have.keys("z1", "z2");
        expect(map).to.not.have.deep.keys("z1", "z2");
      });

      it("should work with Symbol keys", function () {
        const foo = Symbol("foo");
        const symbolMap = Map([
          [foo, 1],
          ["bar", 2],
        ]);

        expect(symbolMap).to.include.key(foo);
        expect(symbolMap).to.have.all.keys(foo, "bar");
        expect(symbolMap).to.have.keys([foo, "bar"]);
        expect(symbolMap).to.not.have.key(Symbol("foo"));
        fail(
          () => expect(symbolMap).to.have.all.keys(foo, "baz"),
          "to have keys Symbol(foo), and 'baz'",
        );
      });

      it("should work with keys that are not strings", function () {
        const numberMap = Map([
          [1, "a"],
          [2, "b"],
        ]);
        expect(numberMap).to.have.all.keys(1, 2);
        expect(numberMap).to.include.key(1);
        expect(Map([[true, 1]])).to.have.key(true);
        expect(Map([[null, 1]])).to.have.key(null);
        fail(
          () => expect(numberMap).to.have.all.keys(1, 3),
          "to have keys 1, and 3",
        );
      });

      it("should not confuse a key with its string", function () {
        expect(Map([[1, "a"]])).to.not.have.key("1");
        expect(Map({ 1: "a" })).to.not.have.key(1);
        expect(Map({ 1: "a" })).to.have.key("1");
      });

      it("should compare collection keys by value", function () {
        const listKeyMap = Map([[List.of(1, 2), "a"]]);

        expect(listKeyMap).to.have.keys([List.of(1, 2)]);
        expect(listKeyMap).to.not.have.keys([List.of(2, 1)]);
        expect(Map([[Map({ a: 1 }), "a"]])).to.have.keys([Map({ a: 1 })]);
      });

      it("should check the keys of a Set, which are its values", function () {
        expect(Set.of(1, 2)).to.have.all.keys(1, 2);
        expect(Set.of(List.of(1))).to.have.keys([List.of(1)]);
      });

      it("should accept an Array of keys to check against", function () {
        expect(map).to.have.keys(["x", "y"]);
        expect(map).to.have.deep.keys(["x", "y"]);
      });

      it("should accept a List of keys to check against", function () {
        expect(map).to.have.keys(List(["x", "y"]));
        expect(map).to.have.deep.keys(List(["x", "y"]));
      });

      it("should accept a Set of keys to check against", function () {
        expect(map).to.have.keys(Set(["x", "y"]));
        expect(map).to.have.deep.keys(Set(["x", "y"]));
      });

      it("should accept a Stack of keys to check against", function () {
        expect(map).to.have.keys(Stack(["x", "y"]));
        expect(map).to.have.deep.keys(Stack(["x", "y"]));
      });

      it("should accept an Object to check against", function () {
        expect(map).to.have.keys({ x: 6, y: 7 });
        expect(map).to.have.deep.keys({ x: 6, y: 7 });
        expect(List(["x", "y"])).to.have.all.keys({ 0: 4, 1: 5 });
      });

      it("should accept a Map to check against", function () {
        expect(map).to.have.keys(Map({ x: 6, y: 7 }));
        expect(map).to.have.deep.keys(Map({ x: 6, y: 7 }));
      });

      it("should error when given multiple non-scalar arguments", function () {
        const msg =
          "when testing keys against an immutable collection, " +
          "you must give a single Array|Object|String|Collection argument or " +
          "multiple String arguments";

        fail(() => expect(map).to.have.all.keys(["x"], "y"), msg);
        fail(() => expect(map).to.have.all.keys(List(["x"]), "y"), msg);
        fail(() => expect(map).to.have.all.keys(Set(["x"]), "y"), msg);
        fail(() => expect(map).to.have.all.keys(Stack(["x"]), "y"), msg);
        fail(() => expect(map).to.have.all.keys({ x: 1 }, "y"), msg);
        fail(() => expect(map).to.have.all.keys(Map({ x: 1 }), "y"), msg);
      });

      it("should error when given no arguments", function () {
        const msg = "keys required";

        fail(() => expect(map).to.have.all.keys([]), msg);
        fail(() => expect(map).to.have.all.keys(List()), msg);
        fail(() => expect(map).to.have.all.keys(Set()), msg);
        fail(() => expect(map).to.have.all.keys(Stack()), msg);
        fail(() => expect(map).to.have.all.keys({}), msg);
        fail(() => expect(map).to.have.all.keys(Map()), msg);
      });

      it("should pass using `any` given an existing key", function () {
        expect(map).to.have.any.keys("x", "z");
        expect(map).to.have.any.deep.keys("x", "z");
      });

      it("should pass using `not` and `any` given inexisting keys", function () {
        expect(map).to.not.have.any.keys("z1", "z2");
        expect(map).to.not.have.any.deep.keys("z1", "z2");
      });

      it("should pass using `all` given existing keys", function () {
        expect(map).to.have.all.keys("x", "y");
        expect(map).to.have.all.deep.keys("x", "y");
      });

      it("should pass using `not` and `all` given inexisting keys", function () {
        expect(map).to.not.have.all.keys("z1", "y");
        expect(map).to.not.have.all.deep.keys("z1", "y");
      });

      it("should pass using `contain` given an existing key", function () {
        expect(map).to.contain.key("x");
        expect(map).to.contain.deep.key("x");
      });

      it("should not affect the original assertions", function () {
        expect({ x: 1, y: 2 }).to.have.any.keys("x", "z");
        expect({ x: 1, y: 2 }).to.have.any.deep.keys("x", "z");
        expect({ x: 1, y: 2 }).to.have.any.keys("x");
        expect({ x: 1, y: 2 }).to.have.any.deep.keys("x");
        expect({ x: 1, y: 2 }).to.contain.any.keys("y", "z");
        expect({ x: 1, y: 2 }).to.contain.any.deep.keys("y", "z");
        expect({ x: 1, y: 2 }).to.contain.any.keys(["x"]);
        expect({ x: 1, y: 2 }).to.contain.any.deep.keys(["x"]);
        expect({ x: 1, y: 2 }).to.contain.any.keys({ x: 6 });
        expect({ x: 1, y: 2 }).to.contain.any.deep.keys({ x: 6 });
        expect({ x: 1, y: 2 }).to.have.all.keys(["x", "y"]);
        expect({ x: 1, y: 2 }).to.have.all.deep.keys(["x", "y"]);
        expect({ x: 1, y: 2 }).to.have.all.keys({ x: 6, y: 7 });
        expect({ x: 1, y: 2 }).to.have.all.deep.keys({ x: 6, y: 7 });
        expect({ x: 1, y: 2, z: 3 }).to.contain.all.keys(["x", "y"]);
        expect({ x: 1, y: 2, z: 3 }).to.contain.all.deep.keys(["x", "y"]);
        expect({ x: 1, y: 2, z: 3 }).to.contain.all.keys({ x: 6 });
        expect({ x: 1, y: 2, z: 3 }).to.contain.all.deep.keys({ x: 6 });
      });

      it("should show the collection in failure messages", function () {
        fail(
          () => expect(Map({ a: 1 })).to.have.key("b"),
          `expected Map { "a": 1 } to have key 'b'`,
        );
        fail(
          () => expect(Map({ a: 1 })).to.not.have.key("a"),
          `expected Map { "a": 1 } to not have key 'a'`,
        );
      });

      it("should show a diff of the keys on failure, like Chai", function () {
        let error;
        try {
          expect(Map({ b: 2, a: 1 })).to.have.all.keys("c", "a");
        } catch (caught) {
          error = caught;
        }

        expect(error.showDiff).to.be.true;
        expect(error.expected).to.eql(["a", "c"]);
        expect(error.actual).to.eql(["a", "b"]);
      });

      // See https://github.com/astorije/chai-immutable/issues/7
      it("should display a helpful failure output on big objects", function () {
        const lengthyMap = Map({ foo: "foo foo foo foo foo foo foo foo " });

        // Chai shortens long values, but the collection stays readable
        fail(
          () => expect(lengthyMap).to.have.keys("not-foo"),
          /expected Map \{ "foo": "foo foo/,
        );
        fail(
          () => expect(lengthyMap).to.have.deep.keys("not-foo"),
          /expected Map \{ "foo": "foo foo/,
        );

        withoutTruncation(() => {
          fail(() => expect(lengthyMap).to.have.keys("not-foo"), /(foo ){8}/);
          fail(
            () => expect(lengthyMap).to.have.deep.keys("not-foo"),
            /(foo ){8}/,
          );
        });
      });

      it("should pass against Lists", function () {
        expect(List(["x", "y"])).to.have.all.keys(0, 1);
        expect(List(["x", "y"])).to.have.all.keys([0, 1]);
      });

      it("should fail given an inexisting key", function () {
        fail(() => expect(Map({ x: 1 })).to.have.key("z"));
        fail(() => expect(Map({ x: 1 })).to.have.deep.key("z"));
        fail(() => expect({ x: 1 }).to.have.key("z"));
        fail(() => expect({ x: 1 }).to.have.deep.key("z"));
      });

      it("should fail given multiple inexisting keys", function () {
        fail(() => expect(map).to.have.keys("z1", "z2"));
        fail(() => expect(map).to.have.deep.keys("z1", "z2"));
      });

      it("should fail using `not` given multiple existing keys", function () {
        fail(() => expect(map).to.not.have.keys("x", "y"));
        fail(() => expect(map).to.not.have.deep.keys("x", "y"));
      });

      it("should fail using `any` given inexisting keys", function () {
        fail(() => expect(map).to.have.any.keys("z1", "z2"));
        fail(() => expect(map).to.have.any.deep.keys("z1", "z2"));
      });

      it("should fail using `not` and `any` given an existing key", function () {
        fail(() => expect(map).to.not.have.any.keys("x", "z"));
        fail(() => expect(map).to.not.have.any.deep.keys("x", "z"));
      });

      it("should fail using `all` given an inexisting key", function () {
        fail(() => expect(map).to.have.all.keys("z1", "y"));
        fail(() => expect(map).to.have.all.deep.keys("z1", "y"));
      });

      it("should fail using `not` and `all` given existing keys", function () {
        fail(() => expect(map).to.not.have.all.keys("x", "y"));
        fail(() => expect(map).to.not.have.all.deep.keys("x", "y"));
      });

      it("should fail using `contain` given an inexisting key", function () {
        fail(() => expect(map).to.contain.key("z"));
        fail(() => expect(map).to.contain.deep.key("z"));
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutable.Map({ x: 1 })).to.have.key("x");
        expect(clonedImmutable.Map({ x: 1 })).to.have.deep.key("x");
      });
    });

    describe("oneOf method", function () {
      it("should pass given a member of an immutable collection", function () {
        expect(2).to.be.oneOf(List.of(1, 2, 3));
        expect("a").to.be.oneOf(Set.of("a", "b"));
        expect(1).to.be.oneOf(Map({ x: 1 }));
      });

      it("should compare an immutable target by value", function () {
        expect(Map({ a: 1 })).to.be.oneOf([Map({ a: 1 }), Map({ b: 2 })]);
        expect(Map({ a: 1 })).to.be.oneOf(List.of(Map({ a: 1 })));
        expect(list3).to.be.oneOf([List.of(1, 2, 3)]);
      });

      it("should compare any target by value given an immutable collection", function () {
        expect(NaN).to.be.oneOf(List.of(NaN));
        expect(new Date(0)).to.be.oneOf(List.of(new Date(0)));
        expect(new Date(0)).to.not.be.oneOf(List.of(new Date(1)));
      });

      it("should pass using `not` given a value that is not a member", function () {
        expect(4).to.not.be.oneOf(List.of(1, 2, 3));
        expect(Map({ a: 1 })).to.not.be.oneOf([Map({ a: 2 })]);
      });

      it("should still work with `deep` and `contain`", function () {
        expect(Map({ a: 1 })).to.be.deep.oneOf([Map({ a: 1 })]);
        expect({ a: List.of(1) }).to.be.deep.oneOf(List.of({ a: List.of(1) }));
        expect("Today is sunny").to.contain.oneOf(List.of("sunny", "rainy"));
        expect(list3).to.contain.oneOf([3, 4]);
      });

      it("should not affect the original assertions", function () {
        expect(2).to.be.oneOf([1, 2]);
        expect({ a: 1 }).to.not.be.oneOf([{ a: 1 }]);
        expect({ a: 1 }).to.be.deep.oneOf([{ a: 1 }]);
      });

      it("should fail given a value that is not a member", function () {
        fail(
          () => expect(4).to.be.oneOf(List.of(1, 2, 3)),
          "expected 4 to be one of [ 1, 2, 3 ]",
        );
        fail(
          () => expect(Map({ a: 1 })).to.be.oneOf([Map({ a: 2 })]),
          'expected Map { "a": 1 } to be one of [ Map { "a": 2 } ]',
        );
      });

      it("should fail using `not` given a member", function () {
        fail(
          () => expect(Map({ a: 1 })).to.not.be.oneOf(List.of(Map({ a: 1 }))),
          'expected Map { "a": 1 } to not be one of [ Map { "a": 1 } ]',
        );
      });

      it("should fail with a custom message", function () {
        fail(
          () => expect(list3).to.be.oneOf([List()], "oops"),
          "oops: expected List [ 1, 2, 3 ] to be one of [ List [] ]",
        );
      });

      it("should fail given a list that is not an array or collection", function () {
        fail(() => expect(Map()).to.be.oneOf("a"), "to be an array");
      });
    });

    describe("property property", function () {
      it("should not affect the original assertion", function () {
        expect({ x: 1 }).to.have.property("x", 1);
      });

      it("should not affect the original assertion using `not`", function () {
        expect({ x: 1 }).not.to.have.property("z");
        expect({ x: 1 }).not.to.have.property("z", 42);
      });

      // All following tests assert against regular `.property` and
      // `.deep.property`. In the Immutable world, these are supposed to carry
      // the same meaning (similar to `.equal` vs. `.deep.equal`).
      const obj = Immutable.fromJS({ x: 1 });
      const nestedObj = Immutable.fromJS({ x: 1, y: { x: 2, y: 3 } });

      it("should fail given an inexisting property", function () {
        fail(() => expect(obj).to.have.property("z"));
        fail(() => expect(obj).to.have.deep.property("z"));
      });

      it("should pass using `not` given an inexisting property", function () {
        expect(obj).not.to.have.property("z");
        expect(obj).not.to.have.deep.property("z");
      });

      it("should pass using `not` given an inexisting property and value", function () {
        expect(obj).not.to.have.property("z", 42);
        expect(obj).not.to.have.deep.property("z", 42);
      });

      it("should pass given an existing property", function () {
        expect(obj).to.have.property("x");
        expect(obj).to.have.deep.property("x");
      });

      it("should fail using `not` given an existing property", function () {
        fail(() => expect(obj).not.to.have.property("x"));
        fail(() => expect(obj).not.to.have.deep.property("x"));
      });

      it("should fail given a property with a bad value", function () {
        fail(() => expect(obj).to.have.property("x", "different"));
        fail(() => expect(obj).to.have.deep.property("x", "different"));
      });

      it("should pass given a property with the good value", function () {
        expect(obj).to.have.property("x", 1);
        expect(obj).to.have.deep.property("x", 1);
      });

      it("should pass given an immutable value", function () {
        const obj2 = Immutable.fromJS({ foo: { bar: 42 } });
        expect(obj2).to.have.property("foo", Map({ bar: 42 }));
        expect(obj2).to.have.deep.property("foo", Map({ bar: 42 }));
      });

      it("should change the subject to the value of that property", function () {
        const sub = nestedObj.get("y");
        expect(nestedObj).to.have.property("y").that.equal(sub);
        expect(nestedObj).to.have.deep.property("y").that.equal(sub);
      });

      describe("using the `nested` flag", function () {
        it("should not affect the original assertion", function () {
          expect({ x: 1, y: { x: 2, y: 3 } }).to.have.nested.property("y.x", 2);
          expect({ x: 1, y: { x: 2, y: 3 } }).to.have.nested.deep.property(
            "y.x",
            2,
          );
        });

        it("should not affect the original assertion using `not`", function () {
          expect({ x: 1, y: { x: 2 } }).not.to.have.nested.property("z.z");
          expect({ x: 1, y: { x: 2 } }).not.to.have.nested.deep.property("z.z");
          expect({ x: 1, y: { x: 2 } }).not.to.have.nested.property("z.z", 42);
          expect({ x: 1, y: { x: 2 } }).not.to.have.nested.deep.property(
            "z.z",
            42,
          );
        });

        it("should fail given an inexisting property", function () {
          fail(() => expect(nestedObj).to.have.nested.property(["y", "z"]));
          fail(() =>
            expect(nestedObj).to.have.nested.deep.property(["y", "z"]),
          );
        });

        it("should pass using `not` given an inexisting property", function () {
          expect(nestedObj).not.to.have.nested.property(["y", "z"]);
          expect(nestedObj).not.to.have.nested.deep.property(["y", "z"]);
          expect(nestedObj).not.to.have.property("a", Map({ x: 2 }));
        });

        it("should pass using `not` given an inexisting property and value", function () {
          expect(obj).not.to.have.nested.property(["y", "x"], "different");
          expect(obj).not.to.have.nested.deep.property(["y", "x"], "different");
        });

        it("should pass given an existing property", function () {
          expect(nestedObj).to.have.nested.property(["y", "x"]);
          expect(nestedObj).to.have.nested.deep.property(["y", "x"]);
        });

        it("should pass given an index", function () {
          const obj2 = Immutable.fromJS({ items: ["a", "b", "c"] });
          expect(obj2).to.have.nested.property(["items", 2], "c");
          expect(obj2).to.have.nested.deep.property(["items", 2], "c");
        });

        it("should fail using `not` given an existing property", function () {
          fail(() => expect(nestedObj).not.to.have.nested.property(["y", "x"]));
          fail(() =>
            expect(nestedObj).not.to.have.nested.deep.property(["y", "x"]),
          );
        });

        it("should fail given a property with a bad value", function () {
          fail(() =>
            expect(nestedObj).to.have.nested.property(["y", "x"], "different"),
          );
          fail(() =>
            expect(nestedObj).to.have.nested.deep.property(
              ["y", "x"],
              "different",
            ),
          );
        });

        it("should pass given a property with the good value", function () {
          expect(nestedObj).to.have.nested.property(["y", "x"], 2);
          expect(nestedObj).to.have.nested.deep.property(["y", "x"], 2);
        });

        it("should fail using `not` given a property with good value", function () {
          fail(() =>
            expect(nestedObj).not.to.have.nested.property(["y", "x"], 2),
          );
          fail(() =>
            expect(nestedObj).not.to.have.nested.deep.property(["y", "x"], 2),
          );
        });

        it("should pass using `not` given a property with a bad value", function () {
          expect(nestedObj).not.to.have.nested.property(
            ["y", "x"],
            "different",
          );
          expect(nestedObj).not.to.have.nested.deep.property(
            ["y", "x"],
            "different",
          );
        });

        it("should pass given an immutable value", function () {
          const nestedObj2 = Immutable.fromJS({ foo: [{ bar: 42 }] });
          expect(nestedObj2).to.have.nested.property(
            "foo[0]",
            Map({ bar: 42 }),
          );
          expect(nestedObj2).to.have.nested.deep.property(
            "foo[0]",
            Map({ bar: 42 }),
          );
        });
      });

      describe("given a string-based path", function () {
        const nestedObj2 = Immutable.fromJS({
          items: [{ name: "Jane" }, { name: "John" }, { name: "Jim" }],
        });

        it("should pass using `nested` given a single index", function () {
          expect(nestedObj2.get("items"))
            .to.have.nested.property("[1]")
            .that.equals(Map({ name: "John" }));
          expect(nestedObj2.get("items"))
            .to.have.nested.deep.property("[1]")
            .that.equals(Map({ name: "John" }));
        });

        it("should pass using `nested` given a single key", function () {
          expect(nestedObj2)
            .to.have.nested.property("items")
            .that.equals(
              List([
                Map({ name: "Jane" }),
                Map({ name: "John" }),
                Map({ name: "Jim" }),
              ]),
            );
          expect(nestedObj2)
            .to.have.nested.deep.property("items")
            .that.equals(
              List([
                Map({ name: "Jane" }),
                Map({ name: "John" }),
                Map({ name: "Jim" }),
              ]),
            );
        });

        it("should pass using `nested` starting with an index", function () {
          expect(nestedObj2.get("items")).to.have.nested.property(
            "[0].name",
            "Jane",
          );
          expect(nestedObj2.get("items")).to.have.nested.deep.property(
            "[0].name",
            "Jane",
          );
        });

        it("should pass using `nested` ending with an index", function () {
          expect(nestedObj2)
            .to.have.nested.property("items[1]")
            .that.equals(Map({ name: "John" }));
          expect(nestedObj2)
            .to.have.nested.deep.property("items[1]")
            .that.equals(Map({ name: "John" }));
        });

        it("should pass using `nested` given mix of keys and indices", function () {
          expect(nestedObj2).to.have.nested.property("items[2].name", "Jim");
          expect(nestedObj2).to.have.nested.deep.property(
            "items[2].name",
            "Jim",
          );
        });

        it("should expect unescaped path strings", function () {
          const css = Map({ ".link[target]": 42 });
          expect(css).to.have.property(".link[target]", 42);
          expect(css).to.have.deep.property(".link[target]", 42);
        });

        it("should expect escaped path strings using `nested`", function () {
          const nestedCss = Map({ ".link": Map({ "[target]": 42 }) });
          expect(nestedCss).to.have.nested.property("\\.link.\\[target\\]", 42);
          expect(nestedCss).to.have.nested.deep.property(
            "\\.link.\\[target\\]",
            42,
          );
        });
      });
    });

    describe("size method", function () {
      it("should pass given the right size", function () {
        expect(list3).to.have.size(3);
      });

      it("should pass using `not` given the wrong size", function () {
        expect(list3).to.not.have.size(42);
      });

      it("should also work with alias sizeOf", function () {
        expect(list3).to.have.sizeOf(3);
        expect(list3).to.not.have.sizeOf(42);
      });

      it("should fail given the wrong size", function () {
        fail(() => expect(list3).to.have.size(42));
      });

      it("should fail using `not` given the right size", function () {
        fail(() => expect(list3).to.not.have.size(3));
      });

      it("should fail given a value that is not an Immutable collection", function () {
        fail(
          () => expect("foo").to.have.size(3),
          "expected 'foo' to be an Immutable collection",
        );
        fail(
          () => expect([1, 2, 3]).to.have.size.least(1),
          "expected [ 1, 2, 3 ] to be an Immutable collection",
        );
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutableList).to.have.size(3);
      });
    });

    describe("size of a lazy Seq", function () {
      // `filter` returns a lazy Seq, which does not know its size until it is
      // evaluated. Evaluating it stores its size, so each assertion gets a new
      // one.
      const lazySeq = () => Immutable.Seq([1, 2, 3, 4]).filter((x) => x > 1);

      it("should work with size", function () {
        expect(lazySeq().size).to.be.undefined;

        expect(lazySeq()).to.have.size(3);
        expect(lazySeq()).to.not.have.size(4);
        expect(lazySeq()).to.have.lengthOf(3);
        assert.sizeOf(lazySeq(), 3);
        fail(
          () => expect(lazySeq()).to.have.size(4),
          "expected Seq [ 2, 3, 4 ] to have size 4 but got 3",
        );
      });

      it("should work with size comparisons", function () {
        expect(lazySeq().size).to.be.undefined;

        expect(lazySeq()).to.have.size.above(2);
        expect(lazySeq()).to.have.size.below(4);
        expect(lazySeq()).to.have.size.least(3);
        expect(lazySeq()).to.have.size.most(3);
        expect(lazySeq()).to.have.size.within(2, 4);
      });

      it("should work given an infinite Seq of known size", function () {
        expect(Immutable.Range(0, Infinity)).to.have.size(Infinity);
      });
    });

    describe("size property", function () {
      it("above should pass given a good min size", function () {
        expect(list3).to.have.size.above(2);
      });

      it("above should pass using `not` given a bad min size", function () {
        expect(list3).to.not.have.size.above(42);
      });

      it("aliases of above should also work", function () {
        expect(list3).to.have.size.gt(2);
        expect(list3).to.have.size.greaterThan(2);
        expect(list3).to.not.have.size.gt(42);
        expect(list3).to.not.have.size.greaterThan(42);
      });

      it("should not affect the original assertions of above", function () {
        expect("foo").to.have.length.above(2);
        expect([1, 2, 3]).to.have.length.above(2);
      });

      it("above should fail given a bad min size", function () {
        fail(() => expect(list3).to.have.size.above(42));
      });

      it("above should fail using `not` given a good min size", function () {
        fail(() => expect(list3).to.not.have.size.above(2));
      });

      it("below should pass given a good max size", function () {
        expect(list3).to.have.size.below(42);
      });

      it("below should pass using `not` given a bad max size", function () {
        expect(list3).to.not.have.size.below(1);
      });

      it("aliases of below should also work", function () {
        expect(list3).to.have.size.lt(4);
        expect(list3).to.have.size.lessThan(4);
        expect(list3).to.not.have.size.lt(1);
        expect(list3).to.not.have.size.lessThan(1);
      });

      it("should not affect the original assertions of below", function () {
        expect("foo").to.have.length.below(4);
        expect([1, 2, 3]).to.have.length.below(4);
      });

      it("below should fail given a bad max size", function () {
        fail(() => expect(list3).to.have.size.below(1));
      });

      it("below should fail using `not` given a good max size", function () {
        fail(() => expect(list3).to.not.have.size.below(42));
      });

      it("within should pass given a good range", function () {
        expect(list3).to.have.size.within(2, 42);
      });

      it("within should pass using `not` given a bad range", function () {
        expect(list3).to.not.have.size.within(10, 20);
      });

      it("should not affect the original assertions of within", function () {
        expect("foo").to.have.length.within(2, 4);
        expect([1, 2, 3]).to.have.length.within(2, 4);
      });

      it("within should fail given a bad range", function () {
        fail(() => expect(list3).to.have.size.within(10, 20));
      });

      it("within should fail using `not` given a good range", function () {
        fail(() => expect(list3).to.not.have.size.within(2, 42));
      });

      it("least should pass given a good min size", function () {
        expect(list3).to.have.size.of.at.least(2);
      });

      it("least should pass using `not` given a bad min size", function () {
        expect(list3).to.not.have.size.of.at.least(42);
      });

      it("aliases of least should also work", function () {
        expect(list3).to.have.size.gte(2);
        expect(list3).to.not.have.size.gte(42);
      });

      it("should not affect the original assertions of least", function () {
        expect("foo").to.have.length.of.at.least(2);
        expect([1, 2, 3]).to.have.length.of.at.least(3);
      });

      it("least should fail given a bad min size", function () {
        fail(() => expect(list3).to.have.size.of.at.least(42));
      });

      it("least should fail using `not` given a good min size", function () {
        fail(() => expect(list3).to.not.have.size.of.at.least(2));
      });

      it("most should pass given a good max size", function () {
        expect(list3).to.have.size.of.at.most(42);
      });

      it("most should pass using `not` given a bad max size", function () {
        expect(list3).to.not.have.size.of.at.most(2);
      });

      it("aliases of most should also work", function () {
        expect(list3).to.have.size.lte(42);
        expect(list3).to.not.have.size.lte(2);
      });

      it("should not affect the original assertions of most", function () {
        expect("foo").to.have.length.of.at.most(4);
        expect([1, 2, 3]).to.have.length.of.at.most(3);
      });

      it("most should fail given a good max size", function () {
        fail(() => expect(list3).to.have.size.of.at.most(2));
      });

      it("most should fail using `not` given a bad max size", function () {
        fail(() => expect(list3).to.not.have.size.of.at.most(42));
      });

      it("should work if using different copies of Immutable", function () {
        expect(clonedImmutableList).to.have.size.above(2);
      });
    });

    describe("length and lengthOf", function () {
      it("should check the size of a collection", function () {
        expect(list3).to.have.lengthOf(3);
        expect(list3).to.have.length(3);
        expect(Map({ a: 1 })).to.have.lengthOf(1);
        expect(List()).to.have.lengthOf(0);
      });

      it("should pass using `not` given a different size", function () {
        expect(list3).to.not.have.lengthOf(42);
      });

      it("should fail given a different size", function () {
        fail(
          () => expect(list3).to.have.lengthOf(42),
          "expected List [ 1, 2, 3 ] to have size 42 but got 3",
        );
      });

      it("should fail using `not` given the same size", function () {
        fail(() => expect(list3).to.not.have.lengthOf(3));
      });

      it("should chain to a comparison of the size", function () {
        expect(list3).to.have.length.above(2);
        expect(list3).to.have.lengthOf.below(4);
        expect(list3).to.have.length.within(2, 4);
        expect(list3).to.have.length.least(3);
        expect(list3).to.have.length.most(3);
        fail(() => expect(list3).to.have.length.above(3));
      });

      it("should not affect the original assertions", function () {
        expect([1, 2, 3]).to.have.lengthOf(3);
        expect("foo").to.have.length.above(2);
        expect(new globalThis.Map([["a", 1]])).to.have.lengthOf(1);
        fail(() => expect([1, 2, 3]).to.have.lengthOf(42));
      });
    });

    // See https://github.com/astorije/chai-immutable/issues/207
    describe("custom messages", function () {
      it("should be shown when equal fails", function () {
        fail(() => expect(list3).to.equal(List(), "oops"), /^oops: /);
        fail(() => expect(list3).to.not.eql(list3, "oops"), /^oops: /);
      });

      it("should be shown when referenceEqual fails", function () {
        fail(() => expect(list3).to.referenceEqual(List(), "oops"), /^oops: /);
      });

      it("should be shown when include fails", function () {
        fail(() => expect(list3).to.include(42, "oops"), /^oops: /);
      });

      it("should be shown when property fails", function () {
        fail(() => expect(Map()).to.have.property("a", 1, "oops"), /^oops: /);
      });

      it("should be shown when size fails", function () {
        fail(() => expect(list3).to.have.size(42, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.sizeOf(42, "oops"), /^oops: /);
        fail(() => expect("foo").to.have.size(3, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.size.least(42, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.size.most(1, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.size.above(42, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.size.below(1, "oops"), /^oops: /);
        fail(() => expect(list3).to.have.size.within(5, 10, "oops"), /^oops: /);
      });

      it("should still be accepted by expect", function () {
        fail(() => expect(list3, "oops").to.equal(List()), /^oops: /);
        fail(() => expect([], "oops").to.be.immutable, /^oops: /);
      });
    });
  });

  describe("TDD interface", function () {
    describe("equal assertion", function () {
      it("should pass given equal values", function () {
        assert.equal(list3, List.of(1, 2, 3));
      });

      it("should pass given deeply equal values", function () {
        assert.equal(deepMap, sameDeepMap);
      });

      it("should not affect the original assertion", function () {
        assert.equal(42, 42);
        assert.equal(3, "3");
      });

      // See https://github.com/astorije/chai-immutable/issues/7
      it("should display a helpful failure output on big objects", function () {
        const actual = Map({ foo: "foo foo foo foo foo foo foo foo " });
        const expected = Map({ bar: "bar bar bar bar bar bar bar bar " });
        // AssertionError: expected Map { "foo": "foo foo foo foo foo foo fo… to
        // equal Map { "bar": "bar bar bar bar bar bar ba…
        // + expected - actual
        //
        //  {
        // -  "foo": "foo foo foo foo foo foo foo foo"
        // +  "bar": "bar bar bar bar bar bar bar bar"
        //  }
        fail(
          () => assert.equal(actual, expected),
          'expected Map { "foo": "foo foo foo foo foo foo fo… to equal Map { "bar": "bar bar bar bar bar bar ba…',
        );
      });

      it("should fail given a non-Immutable value", function () {
        fail(() => assert.equal([], List()));
      });

      it("should fail given different values", function () {
        fail(() => assert.equal(list3, List()));
      });

      it("should fail given deeply different values", function () {
        fail(() => assert.equal(deepMap, differentDeepMap));
      });

      it("should work if using different copies of Immutable", function () {
        assert.equal(clonedImmutableList, List.of(1, 2, 3));
      });
    });

    describe("referenceEqual assertion", function () {
      it("should pass for equal references", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = list1;

        assert.referenceEqual(list1, list2);
      });

      it("should not pass for different immutable collections with equal values", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = List.of(1, 2, 3);

        fail(() => assert.referenceEqual(list1, list2));
      });
    });

    describe("notEqual assertion", function () {
      it("should pass given different values", function () {
        assert.notEqual(list3, List());
      });

      it("should pass given deeply different values", function () {
        assert.notEqual(deepMap, differentDeepMap);
      });

      it("should not affect the original assertion", function () {
        assert.notEqual("oui", "non");
        assert.notEqual({ foo: "bar" }, { foo: "bar" });
      });

      it("should pass given a non-Immutable value", function () {
        assert.notEqual([], List());
      });

      it("should fail given equal values", function () {
        fail(() => assert.notEqual(list3, List.of(1, 2, 3)));
      });

      it("should fail given deeply equal values", function () {
        fail(() => assert.notEqual(deepMap, sameDeepMap));
      });

      it("should work if using different copies of Immutable", function () {
        assert.notEqual(clonedImmutableList, List.of());
      });
    });

    describe("notReferenceEqual assertion", function () {
      it("should pass for different immutable collections with equal values", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = List.of(1, 2, 3);

        assert.notReferenceEqual(list1, list2);
      });

      it("should not pass for different immutable collections with equal values", function () {
        const list1 = List.of(1, 2, 3);
        const list2 = list1;

        fail(() => assert.notReferenceEqual(list1, list2));
      });
    });

    describe("unoverridden strictEqual and deepEqual assertions", function () {
      it("should pass given equal values", function () {
        assert.strictEqual(list3, List.of(1, 2, 3));
        assert.deepEqual(list3, List.of(1, 2, 3));
      });

      it("should pass given deeply equal values", function () {
        assert.strictEqual(deepMap, sameDeepMap);
        assert.deepEqual(deepMap, sameDeepMap);
      });

      it("should fail given different values", function () {
        fail(() => assert.strictEqual(list3, List()));
        fail(() => assert.deepEqual(list3, List()));
      });

      it("should fail given deeply different values", function () {
        fail(() => assert.strictEqual(deepMap, differentDeepMap));
        fail(() => assert.deepEqual(deepMap, differentDeepMap));
      });

      it("should work if using different copies of Immutable", function () {
        assert.strictEqual(clonedImmutableList, List.of(1, 2, 3));
        assert.deepEqual(clonedImmutableList, List.of(1, 2, 3));
      });
    });

    describe("unoverridden notStrictEqual and notDeepEqual assertions", function () {
      it("should pass given different values", function () {
        assert.notStrictEqual(list3, List());
        assert.notDeepEqual(list3, List());
      });

      it("should pass given deeply different values", function () {
        assert.notStrictEqual(deepMap, differentDeepMap);
        assert.notDeepEqual(deepMap, differentDeepMap);
      });

      it("should fail given equal values", function () {
        fail(() => assert.notStrictEqual(list3, List.of(1, 2, 3)));
        fail(() => assert.notDeepEqual(list3, List.of(1, 2, 3)));
      });

      it("should fail given deeply equal values", function () {
        fail(() => assert.notStrictEqual(deepMap, sameDeepMap));
        fail(() => assert.notDeepEqual(deepMap, sameDeepMap));
      });

      it("should work if using different copies of Immutable", function () {
        assert.notStrictEqual(clonedImmutableList, List());
        assert.notDeepEqual(clonedImmutableList, List());
      });
    });

    describe("include assertion", function () {
      const map1 = Map({ a: 1 });
      const map2 = Map({ b: 2 });
      const list = List([map1, map2]);
      const map = Map({ foo: map1, bar: map2 });

      it("should ensure deep equality", function () {
        assert.include(list, map1);
        assert.include(list, Map({ a: 1 }));

        assert.include(map, map1);
        assert.include(map, Map({ a: 1 }));
      });

      it("should find plain values", function () {
        assert.include(map1, 1);
      });

      it("should treat partial collections as sub-collections", function () {
        assert.include(map, Map({ foo: map1 }));
        assert.include(map, Map({ foo: map1, bar: map2 }));
      });
    });

    describe("notInclude assertion", function () {
      const map1 = Map({ a: 1 });
      const map2 = Map({ b: 2 });
      const list = List([map1, map2]);
      const map = Map({ foo: map1, bar: map2 });

      it("should ensure deep equality", function () {
        fail(() => assert.notInclude(map, Map({ foo: map1 })));
        fail(() => assert.notInclude(map, Map({ foo: map1, bar: map2 })));
      });

      it("should fail for existing collections", function () {
        fail(() => assert.notInclude(list, map1));
        fail(() => assert.notInclude(list, Map({ a: 1 })));
      });

      it("should treat partial overlap as failure", function () {
        assert.notInclude(map, Map({ foo: Map({ a: 1, b: 2 }) }));
      });
    });

    describe("property assertions", function () {
      const obj = Immutable.fromJS({ x: 1 });
      const nestedObj = Immutable.fromJS({ x: 1, y: { x: 2, y: 3 } });

      it("should pass for existing property", function () {
        assert.property(obj, "x");
      });

      it("should fail for missing property", function () {
        fail(() => assert.property(obj, "z"));
      });

      it("should pass for missing property using `not`", function () {
        assert.notProperty(obj, "z");
      });

      it("should fail for existing property using `not`", function () {
        fail(() => assert.notProperty(obj, "x"));
      });

      it("should pass for existing property and value", function () {
        assert.propertyVal(obj, "x", 1);
        assert.deepPropertyVal(obj, "x", 1);
      });

      it("should fail for wrong property or value", function () {
        fail(() => assert.propertyVal(obj, "z", 1));
        fail(() => assert.deepPropertyVal(obj, "z", 1));
        fail(() => assert.propertyVal(obj, "x", 42));
        fail(() => assert.deepPropertyVal(obj, "x", 42));
      });

      it("should pass for wrong property or value using `not`", function () {
        assert.notPropertyVal(obj, "z", 1);
        assert.notDeepPropertyVal(obj, "z", 1);
        assert.notPropertyVal(obj, "x", 42);
        assert.notDeepPropertyVal(obj, "x", 42);
        assert.notPropertyVal(obj, "foo", Map({ bar: "baz" }));
        assert.notDeepPropertyVal(obj, "foo", Map({ bar: "baz" }));
      });

      it("should fail for existing property and value using `not`", function () {
        fail(() => assert.notPropertyVal(obj, "x", 1));
        fail(() => assert.notDeepPropertyVal(obj, "x", 1));
      });

      it("should succeed for equal nested property", function () {
        assert.nestedProperty(nestedObj, ["y", "x"]);
      });

      it("should fail for unequal nested property", function () {
        fail(() => assert.nestedPropertyVal(nestedObj, ["y", "x"], 42));
        fail(() => assert.deepNestedPropertyVal(nestedObj, ["y", "x"], 42));
      });
    });

    describe("isImmutable assertion", function () {
      it("should pass given an Immutable value", function () {
        assert.isImmutable(list3);
        assert.isImmutable(Map({ a: 1 }));
      });

      it("should fail given a value that is not Immutable", function () {
        fail(
          () => assert.isImmutable([1, 2, 3]),
          "expected [ 1, 2, 3 ] to be immutable",
        );
      });
    });

    describe("isNotImmutable assertion", function () {
      it("should pass given a value that is not Immutable", function () {
        assert.isNotImmutable([1, 2, 3]);
        assert.isNotImmutable({ a: 1 });
      });

      it("should fail given an Immutable value", function () {
        fail(
          () => assert.isNotImmutable(list3),
          "expected List [ 1, 2, 3 ] to not be immutable",
        );
      });
    });

    describe("immutableTypeOf assertion", function () {
      it("should pass given a value of the given type", function () {
        assert.immutableTypeOf(list3, "List");
        assert.immutableTypeOf(Immutable.OrderedMap({ a: 1 }), "Map");
      });

      it("should fail given a value of another type", function () {
        fail(
          () => assert.immutableTypeOf(Map({ a: 1 }), "List"),
          'expected Map { "a": 1 } to be an Immutable List',
        );
      });

      it("should fail with a custom message", function () {
        fail(
          () => assert.immutableTypeOf([1, 2, 3], "List", "oops"),
          "oops: expected [ 1, 2, 3 ] to be an Immutable List",
        );
      });
    });

    describe("notImmutableTypeOf assertion", function () {
      it("should pass given a value of another type", function () {
        assert.notImmutableTypeOf(Map({ a: 1 }), "List");
        assert.notImmutableTypeOf([1, 2, 3], "List");
      });

      it("should fail given a value of the given type", function () {
        fail(
          () => assert.notImmutableTypeOf(list3, "List"),
          "expected List [ 1, 2, 3 ] to not be an Immutable List",
        );
      });

      it("should fail with a custom message", function () {
        fail(
          () => assert.notImmutableTypeOf(list3, "List", "oops"),
          "oops: expected List [ 1, 2, 3 ] to not be an Immutable List",
        );
      });
    });

    describe("oneOf assertion", function () {
      it("should pass given a member of an immutable collection", function () {
        assert.oneOf(2, List.of(1, 2, 3));
        assert.oneOf(Map({ a: 1 }), [Map({ a: 1 })]);
      });

      it("should fail with a custom message", function () {
        fail(
          () => assert.oneOf(List.of(1), [List.of(2)], "oops"),
          "oops: expected List [ 1 ] to be one of [ List [ 2 ] ]",
        );
      });
    });

    describe("lengthOf assertion", function () {
      it("should check the size of a collection", function () {
        assert.lengthOf(list3, 3);
        fail(() => assert.lengthOf(list3, 42));
      });

      it("should not affect the original assertion", function () {
        assert.lengthOf([1, 2, 3], 3);
        fail(() => assert.lengthOf([1, 2, 3], 42));
      });
    });

    describe("sizeOf assertion", function () {
      it("should pass given the right size", function () {
        assert.sizeOf(list3, 3);
      });

      it("should work with empty collections", function () {
        assert.sizeOf(List(), 0);
      });

      it("should fail given the wrong size", function () {
        fail(() => assert.sizeOf(list3, 42));
      });

      it("should work if using different copies of Immutable", function () {
        assert.sizeOf(clonedImmutableList, 3);
      });
    });

    // See https://github.com/astorije/chai-immutable/issues/207
    describe("custom messages", function () {
      it("should be shown when assertions fail", function () {
        fail(() => assert.equal(list3, List(), "oops"), /^oops: /);
        fail(() => assert.equal(42, 43, "oops"), /^oops: /);
        fail(() => assert.notEqual(list3, list3, "oops"), /^oops: /);
        fail(() => assert.notEqual(42, 42, "oops"), /^oops: /);
        fail(() => assert.referenceEqual(list3, List(), "oops"), /^oops: /);
        fail(() => assert.notReferenceEqual(list3, list3, "oops"), /^oops: /);
        fail(() => assert.include(list3, 42, "oops"), /^oops: /);
        fail(() => assert.property(Map(), "a", "oops"), /^oops: /);
        fail(() => assert.sizeOf(list3, 42, "oops"), /^oops: /);
        fail(() => assert.isImmutable([], "oops"), /^oops: /);
        fail(() => assert.isNotImmutable(list3, "oops"), /^oops: /);
      });
    });
  });

  describe("collections inside other values", function () {
    // Equal to `List.of(1, 2)`, but built differently, so that the two lists
    // have different internal representations
    const poppedList = List.of(1, 2, 3).pop();

    describe("BDD interface", function () {
      it("should compare them by value with eql", function () {
        expect({ list: poppedList }).to.eql({ list: List.of(1, 2) });
        expect([Map({ a: 1, b: 2 })]).to.eql([Map({ b: 2, a: 1 })]);
        fail(() =>
          expect({ list: poppedList }).to.eql({ list: List.of(1, 3) }),
        );
      });

      it("should compare them by value with deep.include", function () {
        expect([poppedList]).to.deep.include(List.of(1, 2));
        fail(() => expect([poppedList]).to.deep.include(List.of(1, 3)));
      });

      it("should compare them by value with deep.members", function () {
        expect([Set.of(1, 2)]).to.have.deep.members([Set.of(2, 1)]);
        fail(() => expect([Set.of(1, 2)]).to.have.deep.members([Set.of(1)]));
      });

      it("should compare them by value with deep.property", function () {
        expect({ list: poppedList }).to.have.deep.property(
          "list",
          List.of(1, 2),
        );
        fail(() =>
          expect({ list: poppedList }).to.have.deep.property(
            "list",
            List.of(1, 3),
          ),
        );
      });

      it("should compare them by value with deep.oneOf", function () {
        expect(poppedList).to.be.deep.oneOf([List.of(1, 2)]);
        fail(() => expect(poppedList).to.be.deep.oneOf([List.of(1, 3)]));
      });

      it("should not consider them equal to plain values", function () {
        expect({ list: List.of(1, 2) }).to.not.eql({ list: [1, 2] });
        expect({ list: [1, 2] }).to.not.eql({ list: List.of(1, 2) });
      });

      it("should not affect values that are not Immutable", function () {
        expect({ a: [1, 2] }).to.eql({ a: [1, 2] });
        fail(() => expect({ a: [1, 2] }).to.eql({ a: [1, 3] }));
      });
    });

    describe("TDD interface", function () {
      it("should compare them by value with deepEqual", function () {
        assert.deepEqual({ list: poppedList }, { list: List.of(1, 2) });
        assert.notDeepEqual({ list: poppedList }, { list: List.of(1, 3) });
      });

      it("should compare them by value with deepInclude", function () {
        assert.deepInclude([poppedList], List.of(1, 2));
        assert.notDeepInclude([poppedList], List.of(1, 3));
      });

      it("should compare them by value with sameDeepMembers", function () {
        assert.sameDeepMembers([Set.of(1, 2)], [Set.of(2, 1)]);
        assert.notSameDeepMembers([Set.of(1, 2)], [Set.of(1)]);
      });
    });

    it("should keep a deep equality set by the user", function () {
      const deepEqual = () => true;
      // A copy of Chai with its own `Assertion` and `assert`, so that loading
      // the plugin again does not change the Chai used by the other tests
      const otherChai = {
        ...chai,
        Assertion: class extends chai.Assertion {},
        assert: {},
        config: { ...chai.config, deepEqual },
      };

      chaiImmutable(otherChai, chai.util);

      expect(otherChai.config.deepEqual).to.equal(deepEqual);
    });
  });
});
