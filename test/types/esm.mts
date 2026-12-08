// Checked by `tsc`, never run: the plugin loaded from an ES module, as shown in
// the README, gets the same types as with `require()` in `types.ts`.

import * as chai from 'chai';
import chaiImmutable from '../../chai-immutable.js';

chai.use(chaiImmutable);

const { assert, expect } = chai;

expect([1, 2, 3]).to.have.size(3, 'message');
expect([1, 2, 3]).to.referenceEqual([1, 2, 3], 'message');
assert.sizeOf([1, 2, 3], 3, 'message');

// @ts-expect-error A size is a number
expect([1, 2, 3]).to.have.size('3');
