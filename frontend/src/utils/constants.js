export const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', monaco: 'javascript', ext: '.js' },
  { value: 'typescript', label: 'TypeScript', monaco: 'typescript', ext: '.ts' },
  { value: 'python', label: 'Python', monaco: 'python', ext: '.py' },
  { value: 'java', label: 'Java', monaco: 'java', ext: '.java' },
  { value: 'c', label: 'C', monaco: 'c', ext: '.c' },
  { value: 'cpp', label: 'C++', monaco: 'cpp', ext: '.cpp' },
  { value: 'php', label: 'PHP', monaco: 'php', ext: '.php' },
  { value: 'csharp', label: 'C#', monaco: 'csharp', ext: '.cs' },
  { value: 'go', label: 'Go', monaco: 'go', ext: '.go' },
  { value: 'rust', label: 'Rust', monaco: 'rust', ext: '.rs' },
  { value: 'ruby', label: 'Ruby', monaco: 'ruby', ext: '.rb' },
  { value: 'kotlin', label: 'Kotlin', monaco: 'kotlin', ext: '.kt' },
  { value: 'swift', label: 'Swift', monaco: 'swift', ext: '.swift' },
  { value: 'scala', label: 'Scala', monaco: 'scala', ext: '.scala' },
  { value: 'sql', label: 'SQL', monaco: 'sql', ext: '.sql' },
  { value: 'shell', label: 'Shell / Bash / PS1', monaco: 'shell', ext: '.sh' },
  { value: 'html', label: 'HTML', monaco: 'html', ext: '.html' },
  { value: 'css', label: 'CSS / SCSS', monaco: 'css', ext: '.css' },
  { value: 'yaml', label: 'YAML', monaco: 'yaml', ext: '.yaml' },
  { value: 'json', label: 'JSON', monaco: 'json', ext: '.json' },
  { value: 'other', label: 'Other / Generic Code', monaco: 'plaintext', ext: '.txt' }
];

export const SEVERITY_ORDER = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

export const SAMPLE_SNIPPETS = {
  javascript: `// Sample vulnerable Express route for security audit testing
const express = require('express');
const { exec } = require('child_process');
const app = express();

const apiKey = "sk-live-1234567890abcdef1234567890";

app.get('/user', async (req, res) => {
  var userId = req.query.id;
  const query = "SELECT * FROM users WHERE id = " + userId;
  if (userId == "admin") {
    exec("ls " + req.query.folder);
  }
  res.send(\`<h1>Welcome \${req.query.name}</h1>\`);
});`,
  python: `# Sample vulnerable Python handler
import subprocess
import pickle
import hashlib

API_SECRET = "super_secret_hardcoded_key_999"

def process_request(user_input, raw_payload):
    data = pickle.loads(raw_payload)
    digest = hashlib.md5(user_input.encode()).hexdigest()
    subprocess.run("echo " + user_input, shell=True)
    return data, digest`,
  php: `<?php
// Sample vulnerable PHP script
$dbPass = "hardcoded_db_pass_123";
$id = $_GET['id'];
$sql = "SELECT * FROM accounts WHERE id = " . $id;
echo "Hello " . $_GET['name'];
$data = unserialize($_POST['payload']);
?>`,
  c: `#include <stdio.h>
#include <string.h>

void handle_input(char *user_input) {
    char buffer[32];
    strcpy(buffer, user_input);
    printf("%s\\n", buffer);
}`
};

export const detectLanguageFromFilename = (filename = '') => {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
  if (lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) return 'javascript';
  if (lower.endsWith('.py')) return 'python';
  if (lower.endsWith('.java')) return 'java';
  if (lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.cxx') || lower.endsWith('.hpp')) return 'cpp';
  if (lower.endsWith('.c') || lower.endsWith('.h')) return 'c';
  if (lower.endsWith('.php')) return 'php';
  if (lower.endsWith('.cs')) return 'csharp';
  if (lower.endsWith('.go')) return 'go';
  if (lower.endsWith('.rs')) return 'rust';
  if (lower.endsWith('.rb')) return 'ruby';
  if (lower.endsWith('.kt') || lower.endsWith('.kts')) return 'kotlin';
  if (lower.endsWith('.swift')) return 'swift';
  if (lower.endsWith('.scala')) return 'scala';
  if (lower.endsWith('.sql')) return 'sql';
  if (lower.endsWith('.sh') || lower.endsWith('.bash') || lower.endsWith('.zsh') || lower.endsWith('.ps1')) return 'shell';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'css';
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) return 'yaml';
  if (lower.endsWith('.json')) return 'json';
  if (/\.(xml|toml|ini|conf|txt|dart|r|lua|pl)$/.test(lower)) return 'other';
  return null;
};

