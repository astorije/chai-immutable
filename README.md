# Chai Immutable

This plugin provides a set of [Chai](https://www.chaijs.com/) assertions for [Immutable](https://immutable-js.com/), the library of immutable collections for JavaScript and TypeScript.

> **Maintenance status:** While I still maintain this plugin, I do not currently
> use it in my own projects. Starting with v3, I work on it with the help of
> LLMs, and I review every change before merging it. Bug reports and pull
> requests are welcome, but replies may take a while.

<!-- fulky:globals
const chai = require('chai');
const { assert, expect } = chai;

const Immutable = require('immutable');
const {
  List,
  Map,
  OrderedMap,
  Seq,
  Set,
  Stack,
} = Immutable;

chai.use(require('./chai-immutable'));
-->

## Installation

Install via [npm](https://www.npmjs.com/), [pnpm](https://pnpm.io/) or
[Yarn](https://yarnpkg.com/):

```bash
npm install --save-dev chai-immutable
pnpm add --save-dev chai-immutable
yarn add --dev chai-immutable
```

You can then use this plugin like any other Chai plugin.

### CommonJS

<!-- fulky:skip-test -->

```js
const chai = require("chai");
const chaiImmutable = require("chai-immutable");

chai.use(chaiImmutable);
```

### ES modules

<!-- fulky:skip-test -->

```js
import * as chai from "chai";
import chaiImmutable from "chai-immutable";

chai.use(chaiImmutable);
```

### TypeScript

This plugin includes its type declarations. They extend Chai's own types, which
come from [`@types/chai`](https://www.npmjs.com/package/@types/chai) and need to
be installed separately.

### Vitest

[Vitest](https://vitest.dev/)'s `expect` and `assert` are built on Chai, so this
plugin works with them. Give it to the `chai` that Vitest exports, for example
in a [setup file](https://vitest.dev/config/setupfiles):

<!-- fulky:skip-test -->

```js
import { chai } from "vitest";
import chaiImmutable from "chai-immutable";

chai.use(chaiImmutable);
```

Vitest's own `toEqual` already compares Immutable collections by value. This
plugin adds the Chai-style assertions, such as
`expect(list).to.have.size(3)`.

### Using `chai-immutable` with other plugins

If you are using this plugin with
[`chai-as-promised`](https://github.com/domenic/chai-as-promised/) or
[`dirty-chai`](https://github.com/prodatakey/dirty-chai), note that
`chai-immutable` must be loaded **before** any of them. For example:

<!-- fulky:skip-test -->

```js
const chai = require("chai");
const chaiAsPromised = require("chai-as-promised");
const chaiImmutable = require("chai-immutable");
const dirtyChai = require("dirty-chai");
const { expect } = chai;

chai.use(chaiImmutable);
chai.use(chaiAsPromised);
chai.use(dirtyChai);

const { List } = require("immutable");

/* ... */

expect(Promise.resolve(List.of(1, 2, 3))).to.eventually.have.size(3);
expect(true).to.be.true();
```

## Custom failure messages

Like Chai's own assertions, every assertion accepts a custom message, which is
shown when the assertion fails. With `expect`, give it either to `expect()` or
as the last argument of the assertion. With `assert`, give it as the last
argument:

```js
expect(List.of(1, 2, 3), "the list should have 3 items").to.have.size(3);
expect(List.of(1, 2, 3)).to.have.size(3, "the list should have 3 items");
assert.sizeOf(List.of(1, 2, 3), 3, "the list should have 3 items");
```

## Collections inside other values

Chai's deep assertions, such as `eql`, `deep.include`, `deep.members` or
`deep.property`, also compare Immutable collections by value when they are
inside arrays or objects:

```js
expect({ list: List.of(1, 2, 3).pop() }).to.eql({ list: List.of(1, 2) });
expect([Set.of(1, 2)]).to.have.deep.members([Set.of(2, 1)]);
```

For this, the plugin sets Chai's `chai.config.deepEqual` option when it is
loaded, unless it is already set. Setting your own `chai.config.deepEqual`
replaces this behavior.

## Assertions

- [BDD API Reference (Expect / Should)](#bdd-api-reference-expect--should)
  - [`.empty`](#empty)
  - [`.immutable`](#immutable)
  - [`.immutableType(type)`](#immutabletypetype)
  - [`.equal(collection)`](#equalcollection)
  - [`.referenceEqual(value)`](#referenceequalvalue)
  - [`.include(value)`](#includevalue)
  - [`.containSubset(subset)`](#containsubsetsubset)
  - [`.keys(key1[, key2[, ...]])`](#keyskey1-key2-)
  - [`.oneOf(list)`](#oneoflist)
  - [`.property(path[, val])`](#propertypath-val)
  - [`.size(value)`](#sizevalue)
- [TDD API Reference (Assert)](#tdd-api-reference-assert)
  - [`.equal(actual, expected)`](#equalactual-expected)
  - [`.referenceEqual(actual, expected)`](#referenceequalactual-expected)
  - [`.notEqual(actual, expected)`](#notequalactual-expected)
  - [`.notReferenceEqual(actual, expected)`](#notreferenceequalactual-expected)
  - [`.containsSubset(actual, subset)`](#containssubsetactual-subset)
  - [`.oneOf(inList, list)`](#oneofinlist-list)
  - [`.sizeOf(collection, length)`](#sizeofcollection-length)
  - [`.isImmutable(value)`](#isimmutablevalue)
  - [`.isNotImmutable(value)`](#isnotimmutablevalue)
  - [`.immutableTypeOf(value, type)`](#immutabletypeofvalue-type)
  - [`.notImmutableTypeOf(value, type)`](#notimmutabletypeofvalue-type)

## BDD API Reference (Expect / Should)

### .empty

Asserts that the immutable collection is empty.

```js
expect(List()).to.be.empty;
expect(List.of(1, 2, 3)).to.not.be.empty;
```

### .immutable

Asserts that the target is an Immutable collection (a `List`, `Map`, `Set`,
`Seq`...) or `Record`. This is unrelated to Chai's `.frozen`, which checks
`Object.isFrozen()`.

```js
expect(List.of(1, 2, 3)).to.be.immutable;
expect(Map({ a: 1 })).to.be.immutable;
expect([1, 2, 3]).to.not.be.immutable;
expect({ a: 1 }).to.not.be.immutable;
```

### .immutableType(type)

- **@param** _{ String }_ type
- **@param** _{ String }_ message (optional)

Asserts that the target is an Immutable collection or `Record` of the given
type: `"List"`, `"Map"`, `"OrderedMap"`, `"Set"`, `"OrderedSet"`, `"Stack"`,
`"Seq"` or `"Record"`. Types match the way Immutable's own checks do: an
`OrderedMap` is also a `Map`, and an `OrderedSet` also a `Set`. Any other type
throws a `TypeError`.

```js
expect(List.of(1, 2, 3)).to.have.immutableType("List");
expect(OrderedMap({ a: 1 })).to.have.immutableType("OrderedMap");
expect(OrderedMap({ a: 1 })).to.have.immutableType("Map");
expect(Map({ a: 1 })).to.not.have.immutableType("OrderedMap");
expect([1, 2, 3]).to.not.have.immutableType("List");
```

### .equal(collection)

- **@param** _{ Collection }_ collection
- **@param** _{ String }_ message (optional)

Asserts that the values of the target are equivalent to the values of
`collection`. Aliases of Chai's original `equal` method are also supported.

```js
const a = List.of(1, 2, 3);
const b = List.of(1, 2, 3);
expect(a).to.equal(b);
```

Immutable data structures should only contain other immutable data
structures (unlike `Array`s and `Object`s) to be considered immutable and
properly work against `.equal()`. See
[issue #24](https://github.com/astorije/chai-immutable/issues/24) for more
information.

Also, note that `deep.equal` and `eql` are synonyms of `equal` when
tested against immutable data structures, therefore they are aliases to
`equal`.

### .referenceEqual(value)

- **@param** _{Collection}_ value
- **@param** _{ String }_ message (optional)

Asserts that the reference of the target is equivalent to the reference of
`collection`. This method preserves the original behavior of Chai's `equal`.

See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
more details.

```js
const a = List.of(1, 2, 3);
const b = a;
const c = List.of(1, 2, 3);
expect(a).to.referenceEqual(b);
expect(a).to.not.referenceEqual(c);
```

### .include(value)

- **@param** _{ Mixed }_ val
- **@param** _{ String }_ message (optional)

The `include` and `contain` assertions can be used as either property
based language chains or as methods to assert the inclusion of a value or
subset in an immutable collection. When used as language chains, they toggle
the `contains` flag for the `keys` assertion.

Note that `deep.include` behaves exactly like `include` in the context of
immutable data structures.

```js
expect(List([1, 2, 3])).to.include(2);
expect(List([1, 2, 3])).to.deep.include(2);
expect(Map({ foo: "bar", hello: "world" })).to.include("bar");
expect(Map({ a: 1, b: 2, c: 3 })).to.include(Map({ a: 1, b: 2 }));
expect(Map({ foo: "bar", hello: "world" })).to.include.keys("foo");
```

### .containSubset(subset)

- **@param** _{ Mixed }_ subset

Chai's `containSubset`, from Chai 5.2, also works with immutable
collections, as the target, as the expected subset, or inside them. They
are compared as their plain JavaScript versions.

<!-- fulky:skip-test -->

```js
expect(Map({ a: 1, b: 2 })).to.containSubset({ a: 1 });
expect(Map({ a: 1, b: 2 })).to.containSubset(Map({ a: 1 }));
expect({ list: List.of(1, 2) }).to.containSubset({ list: List.of(1, 2) });
```

### .keys(key1[, key2[, ...]])

- **@param** _{ Mixed... | Array | Object | Collection }_ key*N*

Asserts that the target collection has the given keys.

When the target is an object or array, keys can be provided as one or more
string arguments, a single array argument, a single object argument, or an
immutable collection. In the last 2 cases, only the keys in the given
object/collection matter; the values are ignored.

```js
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys("foo", "bar");
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(List(["bar", "foo"]));
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Set(["bar", "foo"]));
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Stack(["bar", "foo"]));
expect(List(["x", "y"])).to.have.all.keys(0, 1);

expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(["foo", "bar"]);
expect(List(["x", "y"])).to.have.all.keys([0, 1]);

// Values in the passed object are ignored:
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys({ bar: 6, foo: 7 });
expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Map({ bar: 6, foo: 7 }));
expect(List(["x", "y"])).to.have.all.keys({ 0: 4, 1: 5 });
```

Keys can be of any type, as in Immutable: they are not turned into strings, as
Chai does for objects, so `1` and `"1"` are different keys. Keys that are
collections are compared by value, and must be given in an array, since a
single collection gives the keys to check.

```js
expect(Map([[1, "a"]])).to.have.key(1);
expect(Map([[1, "a"]])).to.not.have.key("1");
expect(Map([[List.of(1, 2), "a"]])).to.have.keys([List.of(1, 2)]);
```

A Map created from an object has string keys, since an object's keys are
always strings in JavaScript:

```js
expect(Map({ 1: "a" })).to.have.key("1");
expect(Map({ 1: "a" })).to.not.have.key(1);
```

Note that `deep.property` behaves exactly like `property` in the context of
immutable data structures.

By default, the target must have all of the given keys and no more. Add
`.any` earlier in the chain to only require that the target have at least
one of the given keys. Also, add `.not` earlier in the chain to negate
`.keys`. It's often best to add `.any` when negating `.keys`, and to use
`.all` when asserting `.keys` without negation.

When negating `.keys`, `.any` is preferred because `.not.any.keys` asserts
exactly what's expected of the output, whereas `.not.all.keys` creates
uncertain expectations.

```js
// Recommended; asserts that target doesn't have any of the given keys
expect(Map({ a: 1, b: 2 })).to.not.have.any.keys("c", "d");

// Not recommended; asserts that target doesn't have all of the given
// keys but may or may not have some of them
expect(Map({ a: 1, b: 2 })).to.not.have.all.keys("c", "d");
```

When asserting `.keys` without negation, `.all` is preferred because
`.all.keys` asserts exactly what's expected of the output, whereas
`.any.keys` creates uncertain expectations.

```js
// Recommended; asserts that target has all the given keys
expect(Map({ a: 1, b: 2 })).to.have.all.keys("a", "b");

// Not recommended; asserts that target has at least one of the given
// keys but may or may not have more of them
expect(Map({ a: 1, b: 2 })).to.have.any.keys("a", "b");
```

Note that `.all` is used by default when neither `.all` nor `.any` appear
earlier in the chain. However, it's often best to add `.all` anyway because
it improves readability.

```js
// Both assertions are identical
expect(Map({ a: 1, b: 2 })).to.have.all.keys("a", "b"); // Recommended
expect(Map({ a: 1, b: 2 })).to.have.keys("a", "b"); // Not recommended
```

Add `.include` earlier in the chain to require that the target's keys be a
superset of the expected keys, rather than identical sets.

```js
// Target object's keys are a superset of ['a', 'b'] but not identical
expect(Map({ a: 1, b: 2, c: 3 })).to.include.all.keys("a", "b");
expect(Map({ a: 1, b: 2, c: 3 })).to.not.have.all.keys("a", "b");
```

However, if `.any` and `.include` are combined, only the `.any` takes
effect. The `.include` is ignored in this case.

```js
// Both assertions are identical
expect(Map({ a: 1 })).to.have.any.keys("a", "b");
expect(Map({ a: 1 })).to.include.any.keys("a", "b");
```

The alias `.key` can be used interchangeably with `.keys`.

```js
expect(Map({ foo: 1 })).to.have.key("foo");
```

### .oneOf(list)

- **@param** _{ Array | Collection }_ list
- **@param** _{ String }_ message (optional)

Asserts that the target is a member of `list`, which can be an array or an
immutable collection. When the target or `list` is immutable, the target is
compared to each member by value, like with `.equal`, so `.deep` is not needed.

```js
expect(2).to.be.oneOf(List.of(1, 2, 3));
expect(Map({ a: 1 })).to.be.oneOf([Map({ a: 1 }), Map({ b: 2 })]);
expect(Map({ a: 1 })).to.be.oneOf(List.of(Map({ a: 1 })));
expect(4).to.not.be.oneOf(List.of(1, 2, 3));
```

### .property(path[, val])

- **@param** _{ String | Array | Collection }_ path
- **@param** _{ Mixed }_ val (optional)
- **@param** _{ String }_ message (optional)

Asserts that the target has a property with the given `path`.

```js
expect(Map({ a: 1 })).to.have.property("a");
```

When `val` is provided, `.property` also asserts that the property's value
is equal to the given `val`. `val` can be an immutable collection.

```js
expect(Map({ a: 1 })).to.have.property("a", 1);
```

Note that `deep.property` behaves exactly like `property` in the context of
immutable data structures.

Add `.nested` earlier in the chain to enable dot- and bracket-notation when
referencing nested properties. An immutable `List` can also be used as the
starting point of a `nested.property`.

```js
expect(Immutable.fromJS({ a: { b: ["x", "y"] } })).to.have.nested.property(
  "a.b[1]",
);
expect(Immutable.fromJS({ a: { b: ["x", "y"] } })).to.have.nested.property(
  "a.b[1]",
  "y",
);
expect(Immutable.fromJS({ a: { b: ["x", "y"] } })).to.have.nested.property(
  ["a", "b", 1],
  "y",
);
expect(Immutable.fromJS({ a: { b: ["x", "y"] } })).to.have.nested.property(
  List(["a", "b", 1]),
  "y",
);
```

If `.` or `[]` are part of an actual property name, they can be escaped by
adding two backslashes before them.

```js
expect(Immutable.fromJS({ ".a": { "[b]": "x" } })).to.have.nested.property(
  "\\.a.\\[b\\]",
);
```

Add `.not` earlier in the chain to negate `.property`.

```js
expect(Map({ a: 1 })).to.not.have.property("b");
```

However, it's dangerous to negate `.property` when providing `val`. The
problem is that it creates uncertain expectations by asserting that the
target either doesn't have a property at the given `path`, or that it
does have a property at the given key `path` but its value isn't equal to
the given `val`. It's often best to identify the exact output that's
expected, and then write an assertion that only accepts that exact output.

When the target isn't expected to have a property at the given
`path`, it's often best to assert exactly that.

```js
expect(Map({ b: 2 })).to.not.have.property("a"); // Recommended
expect(Map({ b: 2 })).to.not.have.property("a", 1); // Not recommended
```

When the target is expected to have a property at the given key `path`,
it's often best to assert that the property has its expected value, rather
than asserting that it doesn't have one of many unexpected values.

```js
expect(Map({ a: 3 })).to.have.property("a", 3); // Recommended
expect(Map({ a: 3 })).to.not.have.property("a", 1); // Not recommended
```

`.property` changes the target of any assertions that follow in the chain
to be the value of the property from the original target object.

```js
expect(Map({ a: 1 }))
  .to.have.property("a")
  .that.is.a("number");
```

### .size(value)

- **@param** _{ Number }_ size
- **@param** _{ String }_ message (optional)

Asserts that the immutable collection has the expected size.

```js
expect(List.of(1, 2, 3)).to.have.size(3);
```

A lazy `Seq` of unknown size, such as one returned by `filter`, is evaluated
to get its size. `.empty` only evaluates it up to its first value.

```js
expect(Seq([1, 2, 3]).filter((x) => x > 1)).to.have.size(2);
```

It can also be used as a chain precursor to a value comparison for the
`size` property.

```js
expect(List.of(1, 2, 3)).to.have.size.least(3);
expect(List.of(1, 2, 3)).to.have.size.most(3);
expect(List.of(1, 2, 3)).to.have.size.above(2);
expect(List.of(1, 2, 3)).to.have.size.below(4);
expect(List.of(1, 2, 3)).to.have.size.within(2, 4);
```

Similarly to `length`/`lengthOf`, `sizeOf` is an alias of `size`:

```js
expect(List.of(1, 2, 3)).to.have.sizeOf(3);
```

`length` and `lengthOf` also check the size of an immutable collection,
the way Chai checks the size of a `Map` or a `Set`:

```js
expect(List.of(1, 2, 3)).to.have.lengthOf(3);
expect(List.of(1, 2, 3)).to.have.length.above(2);
```

## TDD API Reference (Assert)

### .equal(actual, expected)

- **@param** _{ Collection }_ actual
- **@param** _{ Collection }_ expected
- **@param** _{ String }_ message (optional)

Asserts that the values of `actual` are equivalent to the values of
`expected`. Note that `.strictEqual()` and `.deepEqual()` assert
exactly like `.equal()` in the context of Immutable data structures.

```js
const a = List.of(1, 2, 3);
const b = List.of(1, 2, 3);
assert.equal(a, b);
```

Immutable data structures should only contain other immutable data
structures (unlike `Array`s and `Object`s) to be considered immutable and
properly work against `.equal()`, `.strictEqual()` or `.deepEqual()`. See
[issue #24](https://github.com/astorije/chai-immutable/issues/24) for more
information.

### .referenceEqual(actual, expected)

- **@param** _{Collection}_ actual
- **@param** _{Collection}_ expected
- **@param** _{ String }_ message (optional)

Asserts that the reference of `actual` is equivalent to the reference of
`expected`. This method preserves the original behavior of Chai's `equal`.

See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
more details.

```js
const a = List.of(1, 2, 3);
const b = a;
const c = List.of(1, 2, 3);
assert.referenceEqual(a, b);
assert.throws(() => assert.referenceEqual(a, c));
```

### .notEqual(actual, expected)

- **@param** _{ Collection }_ actual
- **@param** _{ Collection }_ expected
- **@param** _{ String }_ message (optional)

Asserts that the values of `actual` are not equivalent to the values of
`expected`. Note that `.notStrictEqual()` and `.notDeepEqual()` assert
exactly like `.notEqual()` in the context of Immutable data structures.

```js
const a = List.of(1, 2, 3);
const b = List.of(4, 5, 6);
assert.notEqual(a, b);
```

### .notReferenceEqual(actual, expected)

- **@param** _{Collection}_ actual
- **@param** _{Collection}_ expected
- **@param** _{ String }_ message (optional)

Asserts that the reference of `actual` is not equivalent to the reference of
`expected`. This method preserves the original behavior of Chai's `notEqual`.

See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
more details.

```js
const a = List.of(1, 2, 3);
const b = a;
const c = List.of(1, 2, 3);
assert.throws(() => assert.notReferenceEqual(a, b));
assert.notReferenceEqual(a, c);
```

### .containsSubset(actual, subset)

- **@param** _{ Mixed }_ actual
- **@param** _{ Mixed }_ subset
- **@param** _{ String }_ message (optional)

Chai's `containsSubset` (alias `containSubset`) and
`doesNotContainSubset`, from Chai 5.2, also work with immutable
collections, as `actual`, as `subset`, or inside them. They are compared
as their plain JavaScript versions.

<!-- fulky:skip-test -->

```js
assert.containsSubset(Map({ a: 1, b: 2 }), { a: 1 });
assert.containsSubset(Map({ a: 1, b: 2 }), Map({ a: 1 }));
assert.doesNotContainSubset(Map({ a: 1, b: 2 }), { c: 3 });
```

### .oneOf(inList, list)

- **@param** _{ Mixed }_ inList
- **@param** _{ Array | Collection }_ list
- **@param** _{ String }_ message (optional)

Asserts that `inList` is a member of `list`, which can be an array or an
immutable collection, like [`.oneOf`](#oneoflist).

```js
assert.oneOf(2, List.of(1, 2, 3));
assert.oneOf(Map({ a: 1 }), [Map({ a: 1 }), Map({ b: 2 })]);
```

### .sizeOf(collection, length)

- **@param** _{ Collection }_ collection
- **@param** _{ Number }_ size
- **@param** _{ String }_ message (optional)

Asserts that the immutable collection has the expected size.

```js
assert.sizeOf(List.of(1, 2, 3), 3);
assert.sizeOf(List(), 0);
```

Chai's `lengthOf` also works with immutable collections:

```js
assert.lengthOf(List.of(1, 2, 3), 3);
```

### .isImmutable(value)

- **@param** _{ Mixed }_ value
- **@param** _{ String }_ message (optional)

Asserts that `value` is an Immutable collection or `Record`.

```js
assert.isImmutable(List.of(1, 2, 3));
assert.isImmutable(Map({ a: 1 }));
```

### .isNotImmutable(value)

- **@param** _{ Mixed }_ value
- **@param** _{ String }_ message (optional)

Asserts that `value` is not an Immutable collection or `Record`.

```js
assert.isNotImmutable([1, 2, 3]);
assert.isNotImmutable({ a: 1 });
```

### .immutableTypeOf(value, type)

- **@param** _{ Mixed }_ value
- **@param** _{ String }_ type
- **@param** _{ String }_ message (optional)

Asserts that `value` is an Immutable collection or `Record` of the given type,
like [`.immutableType`](#immutabletypetype).

```js
assert.immutableTypeOf(List.of(1, 2, 3), "List");
assert.immutableTypeOf(OrderedMap({ a: 1 }), "Map");
```

### .notImmutableTypeOf(value, type)

- **@param** _{ Mixed }_ value
- **@param** _{ String }_ type
- **@param** _{ String }_ message (optional)

Asserts that `value` is not an Immutable collection or `Record` of the given
type, like [`.not.immutableType`](#immutabletypetype).

```js
assert.notImmutableTypeOf(Map({ a: 1 }), "List");
assert.notImmutableTypeOf([1, 2, 3], "List");
```
