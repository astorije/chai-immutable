/// <reference types="chai" />

// Chai's own types come from `@types/chai`, which declares a global `Chai`
// namespace. Assertions this plugin overrides (`equal`, `include`, `property`,
// `keys`, `empty`, `least`...) keep Chai's signatures, so only the assertions
// it adds are declared here.
declare global {
  namespace Chai {
    interface Assertion {
      /**
       * Asserts that the target is an Immutable collection or `Record`.
       */
      immutable: Assertion;

      /**
       * Asserts that the target is the same reference as `value`, which is
       * Chai's original `equal` behavior.
       */
      referenceEqual(value: unknown, message?: string): Assertion;

      /**
       * Asserts that the Immutable collection has the given size. Can also be
       * chained with `least`, `most`, `above`, `below` and `within`, like
       * `length`.
       */
      size: Length;

      /** Alias of `size`. */
      sizeOf(size: number, message?: string): Assertion;
    }

    interface Assert {
      /** Asserts that `value` is an Immutable collection or `Record`. */
      isImmutable(value: unknown, message?: string): void;

      /** Asserts that `value` is not an Immutable collection or `Record`. */
      isNotImmutable(value: unknown, message?: string): void;

      /** Asserts that `actual` is the same reference as `expected`. */
      referenceEqual<T>(actual: T, expected: T, message?: string): void;

      /** Asserts that `actual` is not the same reference as `expected`. */
      notReferenceEqual<T>(actual: T, expected: T, message?: string): void;

      /** Asserts that the Immutable collection has the given size. */
      sizeOf(collection: unknown, size: number, message?: string): void;
    }
  }
}

declare const chaiImmutable: Chai.ChaiPlugin;

export = chaiImmutable;
