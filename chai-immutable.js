"use strict";

const Immutable = require("immutable");

module.exports = (chai, utils) => {
  // Immutable 3 only has `Iterable.isIterable` and `Iterable.isIndexed`,
  // Immutable 5 only has `isCollection` and `isIndexed`, Immutable 4 has both.
  // Immutable 3 has no `isImmutable` either: its Records are collections.
  const isCollection =
    typeof Immutable.isCollection === "function"
      ? Immutable.isCollection
      : Immutable.Iterable.isIterable;

  const isIndexed =
    typeof Immutable.isIndexed === "function"
      ? Immutable.isIndexed
      : Immutable.Iterable.isIndexed;

  const isImmutable =
    typeof Immutable.isImmutable === "function"
      ? Immutable.isImmutable
      : isCollection;

  const { Assertion } = chai;

  // Plain JavaScript version of a value, used to show a diff when an assertion
  // fails. Values that are not Immutable are used as is.
  function toJS(value) {
    return isImmutable(value) ? value.toJS() : value;
  }

  // Display of a value in failure messages. Immutable values show their type
  // (`List`, `Map`, the name of a `Record`...), and long ones are shortened
  // the way Chai shortens values, so that the diff shows the details instead.
  function display(value) {
    if (!isImmutable(value)) {
      return utils.objDisplay(value);
    }

    const str = String(value);
    const { truncateThreshold } = chai.config;
    return truncateThreshold && str.length >= truncateThreshold
      ? `${str.slice(0, truncateThreshold)}…`
      : str;
  }

  // Chai's deep assertions, like `eql` or `deep.include`, compare the values
  // they find inside arrays and objects by structure. For an Immutable
  // collection, that is its internal representation, which differs between
  // equal collections built in different ways. Unless the user set their own,
  // give Chai a deep equality that compares Immutable values with
  // `Immutable.is` wherever they are. Chai uses it from version 4.4.
  if (!chai.config.deepEqual) {
    chai.config.deepEqual = (actual, expected) =>
      utils.eql(actual, expected, {
        comparator: (left, right) =>
          isImmutable(left) || isImmutable(right)
            ? Immutable.is(left, right)
            : null,
      });
  }

  // A lazy `Seq`, such as one returned by `filter`, does not know its size
  // before it is evaluated: its `size` is `undefined`, and `count` evaluates
  // it to get the size
  function getSize(collection) {
    return collection.size === undefined ? collection.count() : collection.size;
  }

  function assertIsCollection(obj, msg) {
    new Assertion(obj, msg).assert(
      isCollection(obj),
      "expected #{this} to be an Immutable collection",
    );
  }

  /**
   * ## BDD API Reference
   */

  /**
   * ### .empty
   *
   * Asserts that the immutable collection is empty.
   *
   * ```js
   * expect(List()).to.be.empty;
   * expect(List.of(1, 2, 3)).to.not.be.empty;
   * ```
   *
   * @name empty
   * @namespace BDD
   * @api public
   */

  Assertion.overwriteProperty(
    "empty",
    (_super) =>
      function () {
        const obj = this._obj;

        if (isCollection(obj)) {
          const { size } = obj;

          // Unlike `count`, `isEmpty` only evaluates a lazy `Seq` up to its
          // first value, so it also works on an infinite one
          if (size === undefined) {
            this.assert(
              obj.isEmpty(),
              "expected #{this} to be empty",
              "expected #{this} to not be empty",
            );
          } else {
            this.assert(
              size === 0,
              "expected #{this} to be empty but got size #{act}",
              "expected #{this} to not be empty",
              0,
              size,
              false,
            );
          }
        } else {
          _super.apply(this, arguments);
        }
      },
  );

  /**
   * ### .immutable
   *
   * Asserts that the target is an Immutable collection (a `List`, `Map`, `Set`,
   * `Seq`...) or `Record`. This is unrelated to Chai's `.frozen`, which checks
   * `Object.isFrozen()`.
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.be.immutable;
   * expect(Map({ a: 1 })).to.be.immutable;
   * expect([1, 2, 3]).to.not.be.immutable;
   * expect({ a: 1 }).to.not.be.immutable;
   * ```
   *
   * @name immutable
   * @namespace BDD
   * @api public
   */

  const immutableMessage = "expected #{this} to be immutable";
  const notImmutableMessage = "expected #{this} to not be immutable";

  Assertion.addProperty("immutable", function () {
    this.assert(isImmutable(this._obj), immutableMessage, notImmutableMessage);
  });

  /**
   * ### .immutableType(type)
   *
   * Asserts that the target is an Immutable collection or `Record` of the given
   * type: `"List"`, `"Map"`, `"OrderedMap"`, `"Set"`, `"OrderedSet"`,
   * `"Stack"`, `"Seq"` or `"Record"`. Types match the way Immutable's own
   * checks do: an `OrderedMap` is also a `Map`, and an `OrderedSet` also a
   * `Set`. Any other type throws a `TypeError`.
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.have.immutableType("List");
   * expect(OrderedMap({ a: 1 })).to.have.immutableType("OrderedMap");
   * expect(OrderedMap({ a: 1 })).to.have.immutableType("Map");
   * expect(Map({ a: 1 })).to.not.have.immutableType("OrderedMap");
   * expect([1, 2, 3]).to.not.have.immutableType("List");
   * ```
   *
   * @name immutableType
   * @param {String} type
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  // Immutable 3 has no `Record.isRecord`, but its records are instances of
  // `Record`
  const isRecord =
    typeof Immutable.Record.isRecord === "function"
      ? Immutable.Record.isRecord
      : (value) => value instanceof Immutable.Record;

  // These checks exist in every supported version of Immutable
  const typeChecks = {
    List: Immutable.List.isList,
    Map: Immutable.Map.isMap,
    OrderedMap: Immutable.OrderedMap.isOrderedMap,
    Set: Immutable.Set.isSet,
    OrderedSet: Immutable.OrderedSet.isOrderedSet,
    Stack: Immutable.Stack.isStack,
    Seq: Immutable.Seq.isSeq,
    Record: isRecord,
  };

  Assertion.addMethod("immutableType", function (type, msg) {
    if (msg) {
      utils.flag(this, "message", msg);
    }

    if (!Object.hasOwn(typeChecks, type)) {
      const types = Object.keys(typeChecks).join(", ");
      throw new TypeError(
        `${utils.objDisplay(type)} is not an Immutable type, expected one of: ${types}`,
      );
    }

    this.assert(
      typeChecks[type](this._obj),
      `expected #{this} to be an Immutable ${type}`,
      `expected #{this} to not be an Immutable ${type}`,
    );
  });

  /**
   * ### .equal(collection)
   *
   * Asserts that the values of the target are equivalent to the values of
   * `collection`. Aliases of Chai's original `equal` method are also supported.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = List.of(1, 2, 3);
   * expect(a).to.equal(b);
   * ```
   *
   * Immutable data structures should only contain other immutable data
   * structures (unlike `Array`s and `Object`s) to be considered immutable and
   * properly work against `.equal()`. See
   * [issue #24](https://github.com/astorije/chai-immutable/issues/24) for more
   * information.
   *
   * Also, note that `deep.equal` and `eql` are synonyms of `equal` when
   * tested against immutable data structures, therefore they are aliases to
   * `equal`.
   *
   * @name equal
   * @alias equals
   * @alias eq
   * @alias eql
   * @alias eqls
   * @alias deep.equal
   * @param {Collection} value
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  function assertImmutableEqual(_super) {
    return function (collection, msg) {
      const obj = this._obj;

      if (isImmutable(obj)) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        const actual = display(obj);
        const expected = display(collection);
        this.assert(
          Immutable.is(obj, collection),
          `expected ${actual} to equal ${expected}`,
          `expected ${actual} to not equal ${expected}`,
          toJS(collection),
          toJS(obj),
          true,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  Assertion.overwriteMethod("equal", assertImmutableEqual);
  Assertion.overwriteMethod("equals", assertImmutableEqual);
  Assertion.overwriteMethod("eq", assertImmutableEqual);
  Assertion.overwriteMethod("eql", assertImmutableEqual);
  Assertion.overwriteMethod("eqls", assertImmutableEqual);

  /**
   * ### .referenceEqual(value)
   *
   * Asserts that the reference of the target is equivalent to the reference of
   * `collection`. This method preserves the original behavior of Chai's `equal`.
   *
   * See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
   * more details.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = a;
   * const c = List.of(1, 2, 3);
   * expect(a).to.referenceEqual(b);
   * expect(a).to.not.referenceEqual(c);
   * ```
   *
   * @name referenceEqual
   * @param {Collection} value
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  function assertCollectionReferenceEqual() {
    return function (collection, msg) {
      if (msg) {
        utils.flag(this, "message", msg);
      }

      const obj = this._obj;

      const actual = display(obj);
      const expected = display(collection);
      this.assert(
        obj === collection,
        `expected ${actual} reference to equal ${expected}`,
        `expected ${actual} reference to not equal ${expected}`,
        toJS(collection),
        toJS(obj),
        true,
      );
    };
  }

  Assertion.addMethod("referenceEqual", assertCollectionReferenceEqual());

  /**
   * ### .include(value)
   *
   * The `include` and `contain` assertions can be used as either property
   * based language chains or as methods to assert the inclusion of a value or subset
   * in an immutable collection. When used as language chains, they toggle the
   * `contains` flag for the `keys` assertion.
   *
   * Note that `deep.include` behaves exactly like `include` in the context of
   * immutable data structures.
   *
   * ```js
   * expect(List([1, 2, 3])).to.include(2);
   * expect(List([1, 2, 3])).to.deep.include(2);
   * expect(Map({ foo: "bar", hello: "world" })).to.include("bar");
   * expect(Map({ a: 1, b: 2, c: 3 })).to.include(Map({ a: 1, b: 2 }));
   * expect(Map({ foo: "bar", hello: "world" })).to.include.keys("foo");
   * ```
   *
   * @name include
   * @alias contain
   * @alias includes
   * @alias contains
   * @param {Mixed} val
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  function assertCollectionInclude(_super) {
    return function (val, msg) {
      const obj = this._obj;

      if (isCollection(obj)) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        const isIncluded =
          obj.includes(val) || (isCollection(val) && obj.isSuperset(val));
        // There is no diff to show between a collection and a value it should
        // include, as with Chai's own `include`
        const target = display(obj);
        this.assert(
          isIncluded,
          `expected ${target} to include #{exp}`,
          `expected ${target} to not include #{exp}`,
          val,
          undefined,
          false,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  function chainCollectionInclude(_super) {
    return function () {
      _super.apply(this, arguments);
    };
  }

  ["include", "contain", "contains", "includes"].forEach((keyword) => {
    Assertion.overwriteChainableMethod(
      keyword,
      assertCollectionInclude,
      chainCollectionInclude,
    );
  });

  /**
   * ### .containSubset(subset)
   *
   * Chai's `containSubset`, from Chai 5.2, also works with immutable
   * collections, as the target, as the expected subset, or inside them. They
   * are compared as their plain JavaScript versions.
   *
   * ```js
   * expect(Map({ a: 1, b: 2 })).to.containSubset({ a: 1 });
   * expect(Map({ a: 1, b: 2 })).to.containSubset(Map({ a: 1 }));
   * expect({ list: List.of(1, 2) }).to.containSubset({ list: List.of(1, 2) });
   * ```
   *
   * @name containSubset
   * @param {Mixed} subset
   * @namespace BDD
   * @api public
   */

  function isPlainObject(value) {
    if (value === null || typeof value !== "object") {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  // Plain JavaScript version of a value, including of the Immutable values
  // inside its arrays and plain objects. Other values are used as is, and so
  // are arrays and plain objects with no Immutable value inside.
  function toPlain(value, seen = new WeakSet()) {
    if (isImmutable(value)) {
      return value.toJS();
    }

    if (!Array.isArray(value) && !isPlainObject(value)) {
      return value;
    }

    // Arrays and objects that contain themselves
    if (seen.has(value)) {
      return value;
    }
    seen.add(value);

    const entries = Object.entries(value).map(([key, item]) => [
      key,
      toPlain(item, seen),
    ]);

    if (entries.every(([key, item]) => item === value[key])) {
      return value;
    }

    return Array.isArray(value)
      ? entries.map(([, item]) => item)
      : Object.fromEntries(entries);
  }

  Assertion.overwriteMethod(
    "containSubset",
    (_super) =>
      function (subset) {
        const obj = this._obj;
        this._obj = toPlain(obj);
        try {
          _super.call(this, toPlain(subset));
        } finally {
          this._obj = obj;
        }
      },
  );

  /**
   * ### .keys(key1[, key2[, ...]])
   *
   * Asserts that the target collection has the given keys.
   *
   * When the target is an object or array, keys can be provided as one or more
   * string arguments, a single array argument, a single object argument, or an
   * immutable collection. In the last 2 cases, only the keys in the given
   * object/collection matter; the values are ignored.
   *
   * ```js
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys("foo", "bar");
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(List(["bar", "foo"]));
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Set(["bar", "foo"]));
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Stack(["bar", "foo"]));
   * expect(List(["x", "y"])).to.have.all.keys(0, 1);
   *
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(["foo", "bar"]);
   * expect(List(["x", "y"])).to.have.all.keys([0, 1]);
   *
   * // Values in the passed object are ignored:
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys({ "bar": 6, "foo": 7 });
   * expect(Map({ foo: 1, bar: 2 })).to.have.all.keys(Map({ "bar": 6, "foo": 7 }));
   * expect(List(["x", "y"])).to.have.all.keys({0: 4, 1: 5});
   * ```
   *
   * Keys can be of any type, as in Immutable: they are not turned into strings,
   * as Chai does for objects, so `1` and `"1"` are different keys. Keys that
   * are collections are compared by value, and must be given in an array,
   * since a single collection gives the keys to check.
   *
   * ```js
   * expect(Map([[1, "a"]])).to.have.key(1);
   * expect(Map([[1, "a"]])).to.not.have.key("1");
   * expect(Map([[List.of(1, 2), "a"]])).to.have.keys([List.of(1, 2)]);
   * ```
   *
   * A Map created from an object has string keys, since an object's keys are
   * always strings in JavaScript:
   *
   * ```js
   * expect(Map({ 1: "a" })).to.have.key("1");
   * expect(Map({ 1: "a" })).to.not.have.key(1);
   * ```
   *
   * Note that `deep.property` behaves exactly like `property` in the context of
   * immutable data structures.
   *
   * By default, the target must have all of the given keys and no more. Add
   * `.any` earlier in the chain to only require that the target have at least
   * one of the given keys. Also, add `.not` earlier in the chain to negate
   * `.keys`. It's often best to add `.any` when negating `.keys`, and to use
   * `.all` when asserting `.keys` without negation.
   *
   * When negating `.keys`, `.any` is preferred because `.not.any.keys` asserts
   * exactly what's expected of the output, whereas `.not.all.keys` creates
   * uncertain expectations.
   *
   * ```js
   * // Recommended; asserts that target doesn't have any of the given keys
   * expect(Map({a: 1, b: 2})).to.not.have.any.keys("c", "d");
   *
   * // Not recommended; asserts that target doesn't have all of the given
   * // keys but may or may not have some of them
   * expect(Map({a: 1, b: 2})).to.not.have.all.keys("c", "d");
   * ```
   *
   * When asserting `.keys` without negation, `.all` is preferred because
   * `.all.keys` asserts exactly what's expected of the output, whereas
   * `.any.keys` creates uncertain expectations.
   *
   * ```js
   * // Recommended; asserts that target has all the given keys
   * expect(Map({a: 1, b: 2})).to.have.all.keys("a", "b");
   *
   * // Not recommended; asserts that target has at least one of the given
   * // keys but may or may not have more of them
   * expect(Map({a: 1, b: 2})).to.have.any.keys("a", "b");
   * ```
   *
   * Note that `.all` is used by default when neither `.all` nor `.any` appear
   * earlier in the chain. However, it's often best to add `.all` anyway because
   * it improves readability.
   *
   * ```js
   * // Both assertions are identical
   * expect(Map({a: 1, b: 2})).to.have.all.keys("a", "b"); // Recommended
   * expect(Map({a: 1, b: 2})).to.have.keys("a", "b"); // Not recommended
   * ```
   *
   * Add `.include` earlier in the chain to require that the target's keys be a
   * superset of the expected keys, rather than identical sets.
   *
   * ```js
   * // Target object's keys are a superset of ["a", "b"] but not identical
   * expect(Map({a: 1, b: 2, c: 3})).to.include.all.keys("a", "b");
   * expect(Map({a: 1, b: 2, c: 3})).to.not.have.all.keys("a", "b");
   * ```
   *
   * However, if `.any` and `.include` are combined, only the `.any` takes
   * effect. The `.include` is ignored in this case.
   *
   * ```js
   * // Both assertions are identical
   * expect(Map({a: 1})).to.have.any.keys("a", "b");
   * expect(Map({a: 1})).to.include.any.keys("a", "b");
   * ```
   *
   * The alias `.key` can be used interchangeably with `.keys`.
   *
   * ```js
   * expect(Map({ foo: 1 })).to.have.key("foo");
   * ```
   *
   * @name keys
   * @alias key
   * @alias deep.key
   * @param {...Mixed|Array|Object|Collection} keys
   * @namespace BDD
   * @api public
   */

  function assertKeyedCollectionKeys(_super) {
    return function (keys) {
      const obj = this._obj;

      if (isCollection(obj)) {
        const ssfi = utils.flag(this, "ssfi");

        switch (utils.type(keys)) {
          case "Object":
            // `toArray`, not `toJS`, which would turn keys that are
            // collections into plain arrays and objects
            if (isIndexed(keys)) {
              keys = keys.toArray();
            } else if (isCollection(keys)) {
              keys = keys.keySeq().toArray();
            } else {
              keys = Object.keys(keys);
            }
          // `keys` is now an array so this statement safely falls through
          case "Array":
            if (arguments.length > 1) {
              throw new chai.AssertionError(
                "when testing keys against an immutable collection, you must " +
                  "give a single Array|Object|String|Collection argument or " +
                  "multiple String arguments",
                null,
                ssfi,
              );
            }
            break;
          default:
            keys = Array.prototype.slice.call(arguments);
            break;
        }

        // Keys are not turned into strings, as Chai does for objects: an
        // Immutable collection's keys can be of any type, and `has` compares
        // them by value, so `1` and `"1"` are different keys
        if (!keys.length) {
          throw new chai.AssertionError("keys required", null, ssfi);
        }

        const any = utils.flag(this, "any");
        const contains = utils.flag(this, "contains");
        let ok;
        let str = contains ? "contain " : "have ";

        if (any) {
          ok = keys.some((key) => obj.has(key));
        } else {
          ok = keys.every((key) => obj.has(key));

          if (!contains) {
            ok = ok && keys.length === obj.count();
          }
        }

        if (keys.length > 1) {
          // Not `map(utils.inspect)`: `map` passes more arguments, which
          // `inspect` reads as options
          const inspected = keys.map((key) => utils.inspect(key));
          const last = inspected.pop();
          const conjunction = any ? "or" : "and";
          str += `keys ${inspected.join(", ")}, ${conjunction} ${last}`;
        } else {
          str += `key ${utils.inspect(keys[0])}`;
        }

        // Not `#{act}`, which would show the actual keys, compared below
        const target = display(obj);
        this.assert(
          ok,
          `expected ${target} to ${str}`,
          `expected ${target} to not ${str}`,
          keys.slice(0).sort(utils.compareByInspect),
          obj.keySeq().toArray().sort(utils.compareByInspect),
          true,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  Assertion.overwriteMethod("keys", assertKeyedCollectionKeys);
  Assertion.overwriteMethod("key", assertKeyedCollectionKeys);

  /**
   * ### .oneOf(list)
   *
   * Asserts that the target is a member of `list`, which can be an array or an
   * immutable collection. When the target or `list` is immutable, the target is
   * compared to each member by value, like with `.equal`, so `.deep` is not
   * needed.
   *
   * ```js
   * expect(2).to.be.oneOf(List.of(1, 2, 3));
   * expect(Map({ a: 1 })).to.be.oneOf([Map({ a: 1 }), Map({ b: 2 })]);
   * expect(Map({ a: 1 })).to.be.oneOf(List.of(Map({ a: 1 })));
   * expect(4).to.not.be.oneOf(List.of(1, 2, 3));
   * ```
   *
   * @name oneOf
   * @param {Array|Collection} list
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  Assertion.overwriteMethod(
    "oneOf",
    (_super) =>
      function (list, msg) {
        // Chai only accepts an array of members
        const members = isCollection(list) ? list.valueSeq().toArray() : list;

        // Chai compares the target to each member with `===` unless `.deep`
        // is used, but an immutable value is compared by value, and so are the
        // members of an immutable collection, like `List.includes` does
        if (
          (isImmutable(this._obj) || isCollection(list)) &&
          Array.isArray(members) &&
          !utils.flag(this, "deep") &&
          !utils.flag(this, "contains")
        ) {
          if (msg) {
            utils.flag(this, "message", msg);
          }

          this.assert(
            members.some((member) => Immutable.is(this._obj, member)),
            "expected #{this} to be one of #{exp}",
            "expected #{this} to not be one of #{exp}",
            members,
            this._obj,
          );
        } else {
          _super.call(this, members, msg);
        }
      },
  );

  /**
   * ## parsePath(path)
   *
   * Helper function used to parse string paths into arrays of keys and
   * indices.
   *
   * ```js
   * const parsed = parsePath("myobject.key.subkey");
   * ```
   *
   * ### Paths:
   *
   * - Can be as near infinitely deep and nested
   * - Arrays are also valid using the formal `myobject.document[3].key`.
   * - Literal dots and brackets (not delimiter) must be backslash-escaped.
   *
   * This function is inspired from Chai's original `parsePath` function:
   * https://github.com/chaijs/chai/blob/d664ef4/lib/chai/utils/getPathInfo.js#L46-L74
   *
   * @param {String} path
   * @returns {Array} parsed
   * @api private
   */
  function parsePath(path) {
    // Given the following path: 'a.b[1]'
    // Separates keys followed by indices with a dot: 'a.b.[1]'
    const str = path.replace(/([^\\])\[/g, "$1.[");
    // Extracts all indices and keys into an array: ['a', 'b', '[1]']
    const parts = str.match(/(\\\.|[^.]+?)+/g);

    // Removes brackets and escaping backslashes, and extracts digits from
    // each value in the array: ['a', 'b', 1]
    return parts.map((value) => {
      // Extracts indices wrapped in brackets
      const re = /^\[(\d+)\]$/;
      // Builds ['[<index>]', '<index>'] if value is a digit, null otherwise
      const mArr = re.exec(value);

      // If the value was of form '[<index>]', returns <index>
      // Otherwise, returns the key without the escaping backslashes
      if (mArr) {
        return parseFloat(mArr[1]);
      } else {
        return value.replace(/\\([.[\]])/g, "$1");
      }
    });
  }

  /**
   * ### .property(path[, val])
   *
   * Asserts that the target has a property with the given `path`.
   *
   * ```js
   * expect(Map({a: 1})).to.have.property("a");
   * ```
   *
   * When `val` is provided, `.property` also asserts that the property's value
   * is equal to the given `val`. `val` can be an immutable collection.
   *
   * ```js
   * expect(Map({a: 1})).to.have.property("a", 1);
   * ```
   *
   * Note that `deep.property` behaves exactly like `property` in the context of
   * immutable data structures.
   *
   * Add `.nested` earlier in the chain to enable dot- and bracket-notation when
   * referencing nested properties. An immutable `List` can also be used as the
   * starting point of a `nested.property`.
   *
   * ```js
   * expect(Immutable.fromJS({a: {b: ["x", "y"]}})).to.have.nested.property("a.b[1]");
   * expect(Immutable.fromJS({a: {b: ["x", "y"]}})).to.have.nested.property("a.b[1]", "y");
   * expect(Immutable.fromJS({a: {b: ["x", "y"]}})).to.have.nested.property(["a", "b", 1], "y");
   * expect(Immutable.fromJS({a: {b: ["x", "y"]}})).to.have.nested.property(List(["a", "b", 1]), "y");
   * ```
   *
   * If `.` or `[]` are part of an actual property name, they can be escaped by
   * adding two backslashes before them.
   *
   * ```js
   * expect(Immutable.fromJS({".a": {"[b]": "x"}})).to.have.nested.property("\\.a.\\[b\\]");
   * ```
   *
   * Add `.not` earlier in the chain to negate `.property`.
   *
   * ```js
   * expect(Map({a: 1})).to.not.have.property("b");
   * ```
   *
   * However, it's dangerous to negate `.property` when providing `val`. The
   * problem is that it creates uncertain expectations by asserting that the
   * target either doesn't have a property at the given `path`, or that it
   * does have a property at the given key `path` but its value isn't equal to
   * the given `val`. It's often best to identify the exact output that's
   * expected, and then write an assertion that only accepts that exact output.
   *
   * When the target isn't expected to have a property at the given
   * `path`, it's often best to assert exactly that.
   *
   * ```js
   * expect(Map({b: 2})).to.not.have.property("a"); // Recommended
   * expect(Map({b: 2})).to.not.have.property("a", 1); // Not recommended
   * ```
   *
   * When the target is expected to have a property at the given key `path`,
   * it's often best to assert that the property has its expected value, rather
   * than asserting that it doesn't have one of many unexpected values.
   *
   * ```js
   * expect(Map({a: 3})).to.have.property("a", 3); // Recommended
   * expect(Map({a: 3})).to.not.have.property("a", 1); // Not recommended
   * ```
   *
   * `.property` changes the target of any assertions that follow in the chain
   * to be the value of the property from the original target object.
   *
   * ```js
   * expect(Map({a: 1})).to.have.property("a").that.is.a("number");
   * ```
   *
   * @name property
   * @param {String|Array|Collection} path
   * @param {Mixed} val (optional)
   * @param {String} message (optional)
   * @returns value of property for chaining
   * @namespace BDD
   * @api public
   */

  function assertProperty(_super) {
    return function (path, val, msg) {
      const obj = this._obj;

      if (isCollection(obj)) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        const isNested = utils.flag(this, "nested");
        const negate = utils.flag(this, "negate");

        let descriptor;
        let hasProperty;
        let value;

        if (isNested) {
          descriptor = "nested ";
          if (typeof path === "string") {
            path = parsePath(path);
          }
          value = obj.getIn(path);
          hasProperty = obj.hasIn(path);
        } else {
          value = obj.get(path);
          hasProperty = obj.has(path);
        }

        // When performing a negated assertion for both name and val, merely
        // having a property with the given name isn't enough to cause the
        // assertion to fail. It must both have a property with the given name,
        // and the value of that property must equal the given val. Therefore,
        // skip this assertion in favor of the next.
        if (!negate || arguments.length === 1) {
          this.assert(
            hasProperty,
            `expected #{this} to have ${descriptor}property ` +
              `${utils.inspect(path)}`,
            `expected #{this} to not have ${descriptor}property ` +
              `${utils.inspect(path)}`,
          );
        }

        if (arguments.length > 1) {
          let isEqual;
          if (isCollection(val)) {
            isEqual = Immutable.is(val, value);
          } else {
            isEqual = val === value;
          }

          this.assert(
            hasProperty && isEqual,
            `expected #{this} to have ${descriptor}property ` +
              `${utils.inspect(path)} of #{exp}, but got #{act}`,
            `expected #{this} to not have ${descriptor}property ` +
              `${utils.inspect(path)} of #{act}`,
            val,
            value,
          );
        }

        utils.flag(this, "object", value);
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  Assertion.overwriteMethod("property", assertProperty);

  /**
   * ### .size(value)
   *
   * Asserts that the immutable collection has the expected size.
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.have.size(3);
   * ```
   *
   * A lazy `Seq` of unknown size, such as one returned by `filter`, is evaluated
   * to get its size. `.empty` only evaluates it up to its first value.
   *
   * ```js
   * expect(Seq([1, 2, 3]).filter((x) => x > 1)).to.have.size(2);
   * ```
   *
   * It can also be used as a chain precursor to a value comparison for the
   * `size` property.
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.have.size.least(3);
   * expect(List.of(1, 2, 3)).to.have.size.most(3);
   * expect(List.of(1, 2, 3)).to.have.size.above(2);
   * expect(List.of(1, 2, 3)).to.have.size.below(4);
   * expect(List.of(1, 2, 3)).to.have.size.within(2,4);
   * ```
   *
   * Similarly to `length`/`lengthOf`, `sizeOf` is an alias of `size`:
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.have.sizeOf(3);
   * ```
   *
   * `length` and `lengthOf` also check the size of an immutable collection,
   * the way Chai checks the size of a `Map` or a `Set`:
   *
   * ```js
   * expect(List.of(1, 2, 3)).to.have.lengthOf(3);
   * expect(List.of(1, 2, 3)).to.have.length.above(2);
   * ```
   *
   * @name size
   * @alias sizeOf
   * @param {Number} size
   * @param {String} message (optional)
   * @namespace BDD
   * @api public
   */

  function assertCollectionSize(n, msg) {
    if (msg) {
      utils.flag(this, "message", msg);
    }

    assertIsCollection(this._obj, utils.flag(this, "message"));

    const size = getSize(this._obj);

    this.assert(
      size === n,
      "expected #{this} to have size #{exp} but got #{act}",
      "expected #{this} to not have size #{act}",
      n,
      size,
    );
  }

  function chainCollectionSize() {
    utils.flag(this, "immutable.collection.size", true);
  }

  Assertion.addChainableMethod(
    "size",
    assertCollectionSize,
    chainCollectionSize,
  );
  Assertion.addMethod("sizeOf", assertCollectionSize);

  // `length` and `lengthOf` check the size of Immutable collections, the way
  // Chai checks the size of a `Map` or a `Set`
  function assertLength(_super) {
    return function (n, msg) {
      if (isCollection(this._obj)) {
        assertCollectionSize.call(this, n, msg);
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  function chainLength(_super) {
    return function () {
      if (isCollection(this._obj)) {
        chainCollectionSize.call(this);
      } else {
        _super.call(this);
      }
    };
  }

  Assertion.overwriteChainableMethod("length", assertLength, chainLength);
  Assertion.overwriteChainableMethod("lengthOf", assertLength, chainLength);

  // Numerical comparator overwrites

  function assertCollectionSizeLeast(_super) {
    return function (n, msg) {
      if (utils.flag(this, "immutable.collection.size")) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        assertIsCollection(this._obj, utils.flag(this, "message"));

        const size = getSize(this._obj);

        this.assert(
          size >= n,
          "expected #{this} to have a size of at least #{exp} but got #{act}",
          "expected #{this} to not have a size of at least #{exp} but got " +
            "#{act}",
          n,
          size,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  function assertCollectionSizeMost(_super) {
    return function (n, msg) {
      if (utils.flag(this, "immutable.collection.size")) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        assertIsCollection(this._obj, utils.flag(this, "message"));

        const size = getSize(this._obj);

        this.assert(
          size <= n,
          "expected #{this} to have a size of at most #{exp} but got #{act}",
          "expected #{this} to not have a size of at most #{exp} but got " +
            "#{act}",
          n,
          size,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  function assertCollectionSizeAbove(_super) {
    return function (n, msg) {
      if (utils.flag(this, "immutable.collection.size")) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        assertIsCollection(this._obj, utils.flag(this, "message"));

        const size = getSize(this._obj);

        this.assert(
          size > n,
          "expected #{this} to have a size above #{exp} but got #{act}",
          "expected #{this} to not have a size above #{exp} but got #{act}",
          n,
          size,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  function assertCollectionSizeBelow(_super) {
    return function (n, msg) {
      if (utils.flag(this, "immutable.collection.size")) {
        if (msg) {
          utils.flag(this, "message", msg);
        }

        assertIsCollection(this._obj, utils.flag(this, "message"));

        const size = getSize(this._obj);

        this.assert(
          size < n,
          "expected #{this} to have a size below #{exp} but got #{act}",
          "expected #{this} to not have a size below #{exp} but got #{act}",
          n,
          size,
        );
      } else {
        _super.apply(this, arguments);
      }
    };
  }

  Assertion.overwriteMethod("least", assertCollectionSizeLeast);
  Assertion.overwriteMethod("gte", assertCollectionSizeLeast);

  Assertion.overwriteMethod("most", assertCollectionSizeMost);
  Assertion.overwriteMethod("lte", assertCollectionSizeMost);

  Assertion.overwriteMethod("above", assertCollectionSizeAbove);
  Assertion.overwriteMethod("gt", assertCollectionSizeAbove);
  Assertion.overwriteMethod("greaterThan", assertCollectionSizeAbove);

  Assertion.overwriteMethod("below", assertCollectionSizeBelow);
  Assertion.overwriteMethod("lt", assertCollectionSizeBelow);
  Assertion.overwriteMethod("lessThan", assertCollectionSizeBelow);

  Assertion.overwriteMethod(
    "within",
    (_super) =>
      function (min, max, msg) {
        if (utils.flag(this, "immutable.collection.size")) {
          if (msg) {
            utils.flag(this, "message", msg);
          }

          assertIsCollection(this._obj, utils.flag(this, "message"));

          const size = getSize(this._obj);

          this.assert(
            min <= size && size <= max,
            "expected #{this} to have a size within #{exp} but got #{act}",
            "expected #{this} to not have a size within #{exp} but got #{act}",
            `${min}..${max}`,
            size,
          );
        } else {
          _super.apply(this, arguments);
        }
      },
  );

  /**
   * ## TDD API Reference
   */

  const { assert } = chai;
  const originalEqual = assert.equal;
  const originalNotEqual = assert.notEqual;

  /**
   * ### .equal(actual, expected)
   *
   * Asserts that the values of `actual` are equivalent to the values of
   * `expected`. Note that `.strictEqual()` and `.deepEqual()` assert
   * exactly like `.equal()` in the context of Immutable data structures.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = List.of(1, 2, 3);
   * assert.equal(a, b);
   * ```
   *
   * Immutable data structures should only contain other immutable data
   * structures (unlike `Array`s and `Object`s) to be considered immutable and
   * properly work against `.equal()`, `.strictEqual()` or `.deepEqual()`. See
   * [issue #24](https://github.com/astorije/chai-immutable/issues/24) for more
   * information.
   *
   * @name equal
   * @param {Collection} actual
   * @param {Collection} expected
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.equal = (actual, expected, msg) => {
    // It seems like we shouldn't actually need this check, however,
    // `assert.equal` actually behaves differently than its BDD counterpart!
    // Namely, the BDD version is strict while the "assert" one isn't.
    if (isCollection(actual)) {
      return new Assertion(actual, msg).equal(expected);
    } else {
      return originalEqual(actual, expected, msg);
    }
  };

  /**
   * ### .referenceEqual(actual, expected)
   *
   * Asserts that the reference of `actual` is equivalent to the reference of
   * `expected`. This method preserves the original behavior of Chai's `equal`.
   *
   * See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
   * more details.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = a;
   * const c = List.of(1, 2, 3);
   * assert.referenceEqual(a, b);
   * assert.throws(() => assert.referenceEqual(a, c));
   * ```
   *
   * @name referenceEqual
   * @param {Collection} actual
   * @param {Collection} expected
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.referenceEqual = originalEqual;

  /**
   * ### .notEqual(actual, expected)
   *
   * Asserts that the values of `actual` are not equivalent to the values of
   * `expected`. Note that `.notStrictEqual()` and `.notDeepEqual()` assert
   * exactly like `.notEqual()` in the context of Immutable data structures.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = List.of(4, 5, 6);
   * assert.notEqual(a, b);
   * ```
   *
   * @name notEqual
   * @param {Collection} actual
   * @param {Collection} expected
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.notEqual = (actual, expected, msg) => {
    if (isCollection(actual)) {
      return new Assertion(actual, msg).not.equal(expected);
    } else {
      return originalNotEqual(actual, expected, msg);
    }
  };

  /**
   * ### .notReferenceEqual(actual, expected)
   *
   * Asserts that the reference of `actual` is not equivalent to the reference of
   * `expected`. This method preserves the original behavior of Chai's `notEqual`.
   *
   * See [issue #210](https://github.com/astorije/chai-immutable/issues/210) for
   * more details.
   *
   * ```js
   * const a = List.of(1, 2, 3);
   * const b = a;
   * const c = List.of(1, 2, 3);
   * assert.throws(() => assert.notReferenceEqual(a, b));
   * assert.notReferenceEqual(a, c);
   * ```
   *
   * @name notReferenceEqual
   * @param {Collection} actual
   * @param {Collection} expected
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.notReferenceEqual = originalNotEqual;

  /**
   * ### .containsSubset(actual, subset)
   *
   * Chai's `containsSubset` (alias `containSubset`) and
   * `doesNotContainSubset`, from Chai 5.2, also work with immutable
   * collections, as `actual`, as `subset`, or inside them. They are compared
   * as their plain JavaScript versions.
   *
   * ```js
   * assert.containsSubset(Map({ a: 1, b: 2 }), { a: 1 });
   * assert.containsSubset(Map({ a: 1, b: 2 }), Map({ a: 1 }));
   * assert.doesNotContainSubset(Map({ a: 1, b: 2 }), { c: 3 });
   * ```
   *
   * @name containsSubset
   * @alias containSubset
   * @param {Mixed} actual
   * @param {Mixed} subset
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  /**
   * ### .oneOf(inList, list)
   *
   * Asserts that `inList` is a member of `list`, which can be an array or an
   * immutable collection, like [`.oneOf`](#oneoflist).
   *
   * ```js
   * assert.oneOf(2, List.of(1, 2, 3));
   * assert.oneOf(Map({ a: 1 }), [Map({ a: 1 }), Map({ b: 2 })]);
   * ```
   *
   * @name oneOf
   * @param {Mixed} inList
   * @param {Array|Collection} list
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  /**
   * ### .sizeOf(collection, length)
   *
   * Asserts that the immutable collection has the expected size.
   *
   * ```js
   * assert.sizeOf(List.of(1, 2, 3), 3);
   * assert.sizeOf(List(), 0);
   * ```
   *
   * Chai's `lengthOf` also works with immutable collections:
   *
   * ```js
   * assert.lengthOf(List.of(1, 2, 3), 3);
   * ```
   *
   * @name sizeOf
   * @param {Collection} collection
   * @param {Number} size
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.sizeOf = (collection, expected, msg) => {
    new Assertion(collection, msg).size(expected);
  };

  /**
   * ### .isImmutable(value)
   *
   * Asserts that `value` is an Immutable collection or `Record`.
   *
   * ```js
   * assert.isImmutable(List.of(1, 2, 3));
   * assert.isImmutable(Map({ a: 1 }));
   * ```
   *
   * @name isImmutable
   * @param {Mixed} value
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.isImmutable = (value, msg) => {
    new Assertion(value, msg).assert(isImmutable(value), immutableMessage);
  };

  /**
   * ### .isNotImmutable(value)
   *
   * Asserts that `value` is not an Immutable collection or `Record`.
   *
   * ```js
   * assert.isNotImmutable([1, 2, 3]);
   * assert.isNotImmutable({ a: 1 });
   * ```
   *
   * @name isNotImmutable
   * @param {Mixed} value
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.isNotImmutable = (value, msg) => {
    new Assertion(value, msg).assert(!isImmutable(value), notImmutableMessage);
  };

  /**
   * ### .immutableTypeOf(value, type)
   *
   * Asserts that `value` is an Immutable collection or `Record` of the given
   * type, like [`.immutableType`](#immutabletypetype).
   *
   * ```js
   * assert.immutableTypeOf(List.of(1, 2, 3), "List");
   * assert.immutableTypeOf(OrderedMap({ a: 1 }), "Map");
   * ```
   *
   * @name immutableTypeOf
   * @param {Mixed} value
   * @param {String} type
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.immutableTypeOf = (value, type, msg) => {
    new Assertion(value, msg).to.have.immutableType(type);
  };

  /**
   * ### .notImmutableTypeOf(value, type)
   *
   * Asserts that `value` is not an Immutable collection or `Record` of the
   * given type, like [`.not.immutableType`](#immutabletypetype).
   *
   * ```js
   * assert.notImmutableTypeOf(Map({ a: 1 }), "List");
   * assert.notImmutableTypeOf([1, 2, 3], "List");
   * ```
   *
   * @name notImmutableTypeOf
   * @param {Mixed} value
   * @param {String} type
   * @param {String} message (optional)
   * @namespace Assert
   * @api public
   */

  assert.notImmutableTypeOf = (value, type, msg) => {
    new Assertion(value, msg).to.not.have.immutableType(type);
  };
};
