const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');

test('language preference HTTP route accepts only the five locales and the authenticated account', async (t) => {
  const writes = [];
  const filename = path.resolve(__dirname, '../authController.js');
  const realRequire = createRequire(filename);
  const module = { exports: {} };
  const secret = 'isolated-language-test-secret';
  const requireMock = name => {
    if (name === '../db/database') return {EXECUTESQL: async (...args) => { writes.push(args); return {affectedRows:1}; }};
    if (name === '../../constants/constants') return {ACCESS_TOKEN_SECRET:secret};
    if (name === '../jwt/index' || name === '../services/notifications' || name === '../services/passwordResetService') return {};
    return realRequire(name);
  };
  vm.runInNewContext(`(function(require,module,exports){${fs.readFileSync(filename, 'utf8')}\n})`, {console})(requireMock, module, module.exports);
  const app = express(); app.use(express.json()); app.use('/auth', module.exports);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/auth/language`;
  const token = jwt.sign({id:'test-user'}, secret);
  async function patch(language, auth = token) {
    return fetch(url, {method:'PATCH', headers:{'Content-Type':'application/json', ...(auth ? {Authorization:`Bearer ${auth}`} : {})}, body:JSON.stringify({language, id:'other-user'})});
  }
  for (const language of ['en','fr','es','pt','nl']) {
    const response = await patch(language);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).language, language);
    assert.deepEqual(Array.from(writes.at(-1)[1]), [language, 'test-user']);
  }
  for (const language of ['de','it','ar','ja','ru','zh','ko','pl','tr','xx',null]) assert.equal((await patch(language)).status, 400);
  assert.equal((await patch('nl', null)).status, 401);
  assert.equal((await patch('nl', 'bad-token')).status, 401);
  assert.equal(writes.length, 5);
});
