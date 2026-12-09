// Vitest's `expect` and `assert` are built on Chai: check that the plugin
// works with the `chai` that Vitest exports
import { assert, chai, expect, test } from "vitest";
import chaiImmutable from "chai-immutable";
import { List, Map } from "immutable";

chai.use(chaiImmutable);

test("BDD assertions work with Vitest's expect", () => {
  expect(List.of(1, 2, 3)).to.equal(List.of(1, 2, 3));
  expect(List.of(1, 2, 3)).to.have.size(3);
  expect(Map({ a: 1, b: 2 })).to.have.all.keys("a", "b");
  expect(List.of(1, 2, 3)).to.be.immutable;
  expect({ list: List.of(1, 2, 3).pop() }).to.eql({ list: List.of(1, 2) });
});

test("TDD assertions work with Vitest's assert", () => {
  assert.equal(List.of(1, 2, 3), List.of(1, 2, 3));
  assert.sizeOf(List.of(1, 2, 3), 3);
  assert.isImmutable(Map());
});

test("failures show the plugin's messages", () => {
  expect(() => expect(List.of(1)).to.have.size(2)).to.throw(
    "expected List [ 1 ] to have size 2 but got 1",
  );
});
