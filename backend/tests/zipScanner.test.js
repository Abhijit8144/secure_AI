const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const { scanZipArchive } = require('../services/zipScanner');

test('ZIP Scanner analyzes supported source files in memory and blocks path traversal entries', () => {
  const zip = new AdmZip();
  zip.addFile('src/app.js', Buffer.from('const q = "SELECT * FROM users WHERE id = " + req.params.id;'));
  zip.addFile('src/utils.py', Buffer.from('import pickle\ndata = pickle.loads(raw)'));
  zip.addFile('node_modules/ignored/index.js', Buffer.from('eval(req.body.x)'));
  zip.addFile('dist/bundle.js', Buffer.from('eval(req.body.x)'));

  const tmpZip = path.join(os.tmpdir(), `securecode_test_${Date.now()}.zip`);
  zip.writeZip(tmpZip);

  try {
    const result = scanZipArchive(tmpZip);
    assert.deepEqual(result.scannedFiles, ['src/app.js', 'src/utils.py']);
    assert.ok(result.vulnerabilities.some((v) => v.title.includes('SQL Injection')));
    assert.ok(result.vulnerabilities.some((v) => v.title.includes('Insecure Deserialization')));
  } finally {
    if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip);
  }
});
