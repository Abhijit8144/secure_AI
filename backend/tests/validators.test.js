const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidEmail,
  isStrongPassword,
  isSupportedLanguage,
  detectLanguageFromExtension,
  hasNoSqlOperators
} = require('../utils/validators');

test('Email and password validators enforce security rules', () => {
  assert.equal(isValidEmail('dev@securecode.ai'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isStrongPassword('Passw0rd!'), true);
  assert.equal(isStrongPassword('short1'), false);
  assert.equal(isStrongPassword('onlyletters'), false);
});

test('Language and extension detection supports all 7 required languages', () => {
  for (const lang of ['javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'php']) {
    assert.equal(isSupportedLanguage(lang), true);
  }
  assert.equal(detectLanguageFromExtension('.py'), 'python');
  assert.equal(detectLanguageFromExtension('.tsx'), 'typescript');
  assert.equal(detectLanguageFromExtension('.cpp'), 'cpp');
  assert.equal(detectLanguageFromExtension('.exe'), null);
});

test('NoSQL operator guard detects $ operators', () => {
  assert.equal(hasNoSqlOperators({ email: { $ne: '' } }), true);
  assert.equal(hasNoSqlOperators({ email: 'user@example.com' }), false);
});

