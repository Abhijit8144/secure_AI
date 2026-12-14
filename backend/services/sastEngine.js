const crypto = require('crypto');

/**
 * Deterministic Static Application Security Testing (SAST) & Code Quality Engine.
 * Never executes untrusted source code; performs pattern, line, and structural analysis only.
 */

const VULNERABILITY_RULES = [
  {
    id: 'SQLI_STRING_CONCAT',
    title: 'SQL Injection via Dynamic Query Construction',
    owaspCategory: 'A03:2021 - Injection',
    cweId: 'CWE-89',
    severity: 'Critical',
    languages: '*',
    pattern: /(?:SELECT|INSERT|UPDATE|DELETE|DROP|UNION)\b[\s\S]{0,120}(?:\+\s*(?:req\.|request\.|\$_GET|\$_POST|\$_REQUEST|[a-zA-Z_]\w*)|\$\{[^}]+\}|%s\s*%\s*|f["'][^"']*(?:SELECT|INSERT|UPDATE|DELETE))/i,
    description: 'User-controlled input appears to be concatenated or interpolated directly into an SQL query string.',
    riskExplanation: 'Attackers can manipulate the query structure to bypass authentication, exfiltrate database records, or modify/delete data.',
    recommendation: 'Use parameterized queries (prepared statements) or an ORM with bound parameters instead of string concatenation.',
    secureCodeExample: {
      javascript: "const [rows] = await db.execute('SELECT id, email FROM users WHERE id = ?', [userId]);",
      typescript: "const [rows] = await db.execute('SELECT id, email FROM users WHERE id = ?', [userId]);",
      python: "cursor.execute('SELECT id, email FROM users WHERE id = %s', (user_id,))",
      java: 'PreparedStatement stmt = conn.prepareStatement("SELECT id, email FROM users WHERE id = ?");\nstmt.setInt(1, userId);',
      php: '$stmt = $pdo->prepare("SELECT id, email FROM users WHERE id = :id");\n$stmt->execute(["id" => $userId]);'
    },
    fixExplanation: 'Parameterized queries separate SQL code from data so user input is never interpreted as SQL syntax.'
  },
  {
    id: 'XSS_UNSAFE_SINK',
    title: 'Cross-Site Scripting (XSS) via Unsafe DOM / HTML Sink',
    owaspCategory: 'A03:2021 - Injection',
    cweId: 'CWE-79',
    severity: 'High',
    languages: ['javascript', 'typescript', 'php', 'html', 'csharp', 'ruby', 'go'],
    pattern: /(?:dangerouslySetInnerHTML|\.innerHTML\s*=|document\.write\s*\(|res\.send\s*\(\s*`[^`]*\$\{|echo\s+\$_(?:GET|POST|REQUEST))/i,
    description: 'Untrusted data is written directly into an HTML or DOM sink without contextual encoding or sanitization.',
    riskExplanation: 'An attacker can inject arbitrary JavaScript into the victim browser, stealing session tokens, credentials, or performing unauthorized actions.',
    recommendation: 'Use safe DOM APIs (textContent), React auto-escaping, or sanitize HTML with DOMPurify before rendering.',
    secureCodeExample: {
      javascript: "element.textContent = userInput;\n// Or if HTML is required:\nimport DOMPurify from 'dompurify';\nelement.innerHTML = DOMPurify.sanitize(userInput);",
      typescript: "element.textContent = userInput;",
      php: 'echo htmlspecialchars($userInput, ENT_QUOTES, "UTF-8");'
    },
    fixExplanation: 'Contextual output encoding or strict HTML sanitization neutralizes executable script payloads.'
  },
  {
    id: 'COMMAND_INJECTION',
    title: 'OS Command Injection Risk',
    owaspCategory: 'A03:2021 - Injection',
    cweId: 'CWE-78',
    severity: 'Critical',
    languages: '*',
    pattern: /(?:child_process\.(?:exec|execSync)\s*\(|subprocess\.(?:run|Popen|call)\s*\([^)]*shell\s*=\s*True|os\.system\s*\(|Runtime\.getRuntime\(\)\.exec\s*\(|exec\.Command\s*\(|Process\.Start\s*\(|(?:shell_exec|exec|system|passthru)\s*\(\s*\$|\bsystem\s*\(\s*[a-zA-Z_]\w*)/i,
    description: 'System shell command execution detected with potential dynamic arguments or shell=True.',
    riskExplanation: 'If any part of the command string originates from user input, attackers can chain shell metacharacters (;, &&, |) to execute arbitrary OS commands.',
    recommendation: 'Avoid invoking a shell. Use parameterized process APIs (execFile/spawn with argument arrays, subprocess.run with shell=False) and strict allowlists.',
    secureCodeExample: {
      javascript: "const { execFile } = require('child_process');\nexecFile('ls', ['-la', safeDir], { shell: false }, callback);",
      typescript: "import { execFile } from 'child_process';\nexecFile('ls', ['-la', safeDir], { shell: false }, callback);",
      python: "subprocess.run(['ls', '-la', safe_dir], shell=False, check=True)",
      java: 'new ProcessBuilder("ls", "-la", safeDir).start();',
      php: '$safeArg = escapeshellarg($userArg);\nexec("ls -la " . $safeArg);',
      c: '// Avoid system(); use execve() with validated argument arrays.',
      cpp: '// Avoid system(); use OS-specific CreateProcess / execve with validated args.'
    },
    fixExplanation: 'Passing arguments as an array with shell disabled prevents the OS shell from interpreting metacharacters.'
  },
  {
    id: 'HARDCODED_SECRET',
    title: 'Hardcoded Secret, API Key, or Password',
    owaspCategory: 'A07:2021 - Identification and Authentication Failures',
    cweId: 'CWE-798',
    severity: 'Critical',
    languages: '*',
    pattern: /(?:api[_-]?key|secret[_-]?key|jwt[_-]?secret|password|passwd|private[_-]?key|access[_-]?token|aws[_-]?secret)\s*[:=]\s*["'][^"'\s]{6,}["']|(?:sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36})/i,
    description: 'A credential, API key, or secret token appears to be hardcoded directly in source code.',
    riskExplanation: 'Hardcoded secrets committed to version control or distributed in builds can be extracted by anyone with repository or binary access.',
    recommendation: 'Move all secrets to environment variables or a dedicated secrets manager (AWS Secrets Manager, Vault, etc.) and rotate exposed credentials immediately.',
    secureCodeExample: {
      javascript: 'const apiKey = process.env.API_KEY;\nif (!apiKey) throw new Error("API_KEY environment variable is required");',
      typescript: 'const apiKey = process.env.API_KEY ?? "";',
      python: 'import os\napi_key = os.environ["API_KEY"]',
      java: 'String apiKey = System.getenv("API_KEY");',
      php: '$apiKey = getenv("API_KEY");',
      c: 'const char *apiKey = getenv("API_KEY");',
      cpp: 'const char* apiKey = std::getenv("API_KEY");'
    },
    fixExplanation: 'Loading credentials at runtime from environment variables keeps secrets out of source code and git history.'
  },
  {
    id: 'WEAK_CRYPTO',
    title: 'Insecure Cryptographic Algorithm or Weak Randomness',
    owaspCategory: 'A02:2021 - Cryptographic Failures',
    cweId: 'CWE-327',
    severity: 'High',
    languages: '*',
    pattern: /(?:createHash\s*\(\s*["'](?:md5|sha1)["']\)|hashlib\.(?:md5|sha1)\s*\(|MessageDigest\.getInstance\s*\(\s*["'](?:MD5|SHA-1)["']\)|\bmd5\s*\(|\bsha1\s*\(|AES\/ECB|Math\.random\s*\(\s*\).*(?:token|secret|key|password|otp))/i,
    description: 'Usage of broken cryptographic hash (MD5/SHA-1), insecure ECB cipher mode, or non-cryptographic PRNG (Math.random) for security-sensitive values.',
    riskExplanation: 'MD5 and SHA-1 are vulnerable to collision attacks; ECB leaks plaintext patterns; Math.random() is predictable and unsuitable for tokens or passwords.',
    recommendation: 'Use SHA-256/SHA-3 for integrity, bcrypt/Argon2 for passwords, AES-GCM for encryption, and crypto.randomBytes / secrets module for tokens.',
    secureCodeExample: {
      javascript: "const crypto = require('crypto');\nconst token = crypto.randomBytes(32).toString('hex');",
      typescript: "import crypto from 'crypto';\nconst token = crypto.randomBytes(32).toString('hex');",
      python: 'import secrets\ntoken = secrets.token_hex(32)',
      java: 'SecureRandom random = new SecureRandom();\nbyte[] bytes = new byte[32];\nrandom.nextBytes(bytes);',
      php: '$token = bin2hex(random_bytes(32));',
      c: '// Use OpenSSL RAND_bytes() or OS CSPRNG.',
      cpp: '// Use OpenSSL RAND_bytes() or libsodium randombytes_buf().'
    },
    fixExplanation: 'CSPRNGs and modern authenticated encryption algorithms resist prediction and collision attacks.'
  },
  {
    id: 'PATH_TRAVERSAL',
    title: 'Path Traversal via Unsanitized File Path',
    owaspCategory: 'A01:2021 - Broken Access Control',
    cweId: 'CWE-22',
    severity: 'High',
    languages: '*',
    pattern: /(?:fs\.(?:readFile|readFileSync|writeFile|createReadStream|unlink)\s*\([^)]*(?:req\.|params\.|query\.|body\.)|path\.(?:join|resolve)\s*\([^)]*req\.|open\s*\([^)]*request\.|(?:file_get_contents|include|require)\s*\(\s*\$_(?:GET|POST|REQUEST))/i,
    description: 'File system operation uses user-supplied input without canonicalization or base-directory confinement.',
    riskExplanation: 'Attackers can supply "../" sequences to read or overwrite arbitrary files outside the intended directory (e.g., /etc/passwd or .env).',
    recommendation: 'Strip directory components with path.basename(), resolve the canonical path, and verify it starts with the allowed base directory.',
    secureCodeExample: {
      javascript: "const safeName = path.basename(req.params.file);\nconst resolved = path.resolve(BASE_DIR, safeName);\nif (!resolved.startsWith(BASE_DIR + path.sep)) throw new Error('Access denied');",
      typescript: "const safeName = path.basename(req.params.file);\nconst resolved = path.resolve(BASE_DIR, safeName);",
      python: 'safe_name = os.path.basename(user_filename)\ntarget = os.path.realpath(os.path.join(BASE_DIR, safe_name))\nassert target.startswith(os.path.realpath(BASE_DIR))',
      php: '$safe = basename($_GET["file"]);\n$full = realpath($baseDir . "/" . $safe);'
    },
    fixExplanation: 'Canonical path resolution paired with a prefix check against the base directory blocks directory-escape payloads.'
  },
  {
    id: 'INSECURE_DESERIALIZATION',
    title: 'Insecure Deserialization of Untrusted Data',
    owaspCategory: 'A08:2021 - Software and Data Integrity Failures',
    cweId: 'CWE-502',
    severity: 'Critical',
    languages: '*',
    pattern: /(?:pickle\.loads?\s*\(|yaml\.load\s*\([^)]*(?!Loader\s*=\s*yaml\.SafeLoader)|unserialize\s*\(\s*\$|ObjectInputStream\s*\(|eval\s*\(\s*(?:req\.|request\.|user|input))/i,
    description: 'Potentially unsafe deserialization or dynamic code evaluation (pickle, yaml.load, PHP unserialize, eval) detected.',
    riskExplanation: 'Deserializing untrusted payloads can lead to Remote Code Execution (RCE), privilege escalation, or denial of service.',
    recommendation: 'Use safe data formats like JSON (JSON.parse) or yaml.safe_load(), and never call eval() on untrusted input.',
    secureCodeExample: {
      javascript: 'const data = JSON.parse(rawInput);',
      typescript: 'const data: unknown = JSON.parse(rawInput);',
      python: 'import yaml\ndata = yaml.safe_load(raw_yaml)',
      java: '// Use Jackson ObjectMapper with default typing disabled.',
      php: '$data = json_decode($rawInput, true, 512, JSON_THROW_ON_ERROR);'
    },
    fixExplanation: 'Safe parsers like JSON.parse or yaml.safe_load restrict decoding to primitive data structures without object instantiation.'
  },
  {
    id: 'SSRF_RISK',
    title: 'Server-Side Request Forgery (SSRF) Risk',
    owaspCategory: 'A10:2021 - Server-Side Request Forgery',
    cweId: 'CWE-918',
    severity: 'High',
    languages: '*',
    pattern: /(?:(?:fetch|axios\.(?:get|post|request)|http\.get|https\.get|requests\.(?:get|post)|curl_exec)\s*\([^)]*(?:req\.|request\.|params\.|query\.|body\.|\$_GET|\$_POST))/i,
    description: 'Outbound HTTP request URL appears to be derived directly from user-supplied input.',
    riskExplanation: 'Attackers can force the server to make requests to internal services, cloud metadata endpoints (169.254.169.254), or private networks.',
    recommendation: 'Validate URLs against a strict domain allowlist, block private/loopback IP ranges, and disable HTTP redirects.',
    secureCodeExample: {
      javascript: "const parsed = new URL(userUrl);\nif (!['api.example.com'].includes(parsed.hostname) || parsed.protocol !== 'https:') {\n  throw new Error('Disallowed URL');\n}",
      python: 'from urllib.parse import urlparse\nparsed = urlparse(user_url)\nif parsed.hostname not in ALLOWED_HOSTS: raise ValueError("Blocked host")',
      php: '$host = parse_url($userUrl, PHP_URL_HOST);\nif (!in_array($host, ALLOWED_HOSTS, true)) { throw new Exception("Blocked"); }'
    },
    fixExplanation: 'Enforcing an explicit hostname allowlist and HTTPS protocol prevents access to internal metadata or LAN services.'
  },
  {
    id: 'CSRF_MISSING_PROTECTION',
    title: 'Potential Missing CSRF Protection / Permissive CORS',
    owaspCategory: 'A01:2021 - Broken Access Control',
    cweId: 'CWE-352',
    severity: 'Medium',
    languages: ['javascript', 'typescript', 'python', 'php'],
    pattern: /(?:cors\s*\(\s*\{\s*origin\s*:\s*["']\*["']\s*,\s*credentials\s*:\s*true|app\.use\s*\(\s*cors\s*\(\s*\)\s*\)|csrf\s*[:=]\s*false|@csrf_exempt)/i,
    description: 'Permissive CORS configuration or explicitly disabled CSRF protection detected.',
    riskExplanation: 'Wildcard CORS with credentials or disabled CSRF checks allow malicious third-party sites to trigger authenticated state-changing requests.',
    recommendation: 'Restrict CORS origin to trusted domains, enable SameSite=Strict/Lax cookies, and require CSRF tokens for cookie-authenticated endpoints.',
    secureCodeExample: {
      javascript: "app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));",
      python: '# Remove @csrf_exempt and include CSRF middleware token validation.'
    },
    fixExplanation: 'Explicit origin allowlists and CSRF tokens ensure state-changing requests originate only from trusted frontends.'
  },
  {
    id: 'INSECURE_AUTH',
    title: 'Insecure Authentication or Plaintext Password Check',
    owaspCategory: 'A07:2021 - Identification and Authentication Failures',
    cweId: 'CWE-287',
    severity: 'High',
    languages: '*',
    pattern: /(?:user\.password\s*===?\s*(?:req\.|password|input)|jwt\.sign\s*\([^)]*["'][^"']{1,15}["']|rejectUnauthorized\s*:\s*false|verify\s*=\s*False)/i,
    description: 'Plaintext password comparison, weak JWT signing secret, or disabled TLS certificate verification detected.',
    riskExplanation: 'Plaintext password checks expose credentials if leaked; disabling TLS verification enables Man-in-the-Middle attacks.',
    recommendation: 'Hash passwords with bcrypt/Argon2 and compare using constant-time verification; keep TLS certificate verification enabled.',
    secureCodeExample: {
      javascript: 'const isValid = await bcrypt.compare(candidatePassword, user.passwordHash);',
      python: 'is_valid = bcrypt.checkpw(candidate.encode(), stored_hash)'
    },
    fixExplanation: 'Salted adaptive hashing and constant-time comparison protect stored credentials even in the event of a database breach.'
  },
  {
    id: 'SENSITIVE_INFO_EXPOSURE',
    title: 'Sensitive Information Exposure in Logs or Responses',
    owaspCategory: 'A05:2021 - Security Misconfiguration',
    cweId: 'CWE-200',
    severity: 'Medium',
    languages: '*',
    pattern: /(?:console\.log\s*\([^)]*(?:password|secret|token|apiKey|privateKey)|res\.(?:json|send)\s*\([^)]*err\.stack|DEBUG\s*=\s*True|ini_set\s*\(\s*["']display_errors["']\s*,\s*["']?1)/i,
    description: 'Sensitive data (passwords, tokens, stack traces, or debug mode) may be exposed in logs or HTTP responses.',
    riskExplanation: 'Stack traces and debug logs reveal internal file paths, dependencies, and secrets that aid attackers in crafting targeted exploits.',
    recommendation: 'Sanitize logs to exclude secrets, disable debug flags in production, and return generic error messages to clients.',
    secureCodeExample: {
      javascript: 'res.status(500).json({ success: false, message: "An internal error occurred." });',
      python: 'DEBUG = os.environ.get("DJANGO_DEBUG", "False") == "True"'
    },
    fixExplanation: 'Centralized error handling separates internal diagnostics from safe client-facing responses.'
  },
  {
    id: 'BROKEN_ACCESS_CONTROL',
    title: 'Potential Broken Access Control / Direct Object Reference',
    owaspCategory: 'A01:2021 - Broken Access Control',
    cweId: 'CWE-639',
    severity: 'Medium',
    languages: ['javascript', 'typescript', 'python', 'php'],
    pattern: /(?:findByIdAndDelete|findByIdAndUpdate|destroy|delete)\s*\(\s*req\.params\.id\s*\)|WHERE\s+id\s*=\s*\$_(?:GET|POST)\[|if\s*\(\s*req\.body\.isAdmin/i,
    description: 'Resource modification or privilege check relies directly on client-supplied ID or role flag without ownership verification.',
    riskExplanation: 'Insecure Direct Object References (IDOR) or trusting client-supplied role flags allow attackers to modify other users’ data or escalate privileges.',
    recommendation: 'Scope database queries to req.user.id (e.g., findOneAndDelete({ _id: id, user: req.user.id })) and derive roles from server-side session/JWT.',
    secureCodeExample: {
      javascript: 'const deleted = await Scan.findOneAndDelete({ _id: req.params.id, user: req.user._id });'
    },
    fixExplanation: 'Binding ownership checks directly in the database query enforces tenant isolation.'
  },
  {
    id: 'C_BUFFER_OVERFLOW',
    title: 'Unsafe Memory / Buffer Operation (Buffer Overflow Risk)',
    owaspCategory: 'A06:2021 - Vulnerable and Outdated Components',
    cweId: 'CWE-120',
    severity: 'Critical',
    languages: ['c', 'cpp'],
    pattern: /\b(?:strcpy|strcat|gets|sprintf|vsprintf|scanf\s*\(\s*"%s")\s*\(/,
    description: 'Unbounded string/memory function detected (strcpy, gets, sprintf, strcat).',
    riskExplanation: 'Writing beyond allocated buffer boundaries causes memory corruption, crashes, or arbitrary code execution.',
    recommendation: 'Replace with bounded alternatives such as strncpy, snprintf, fgets, or std::string in C++.',
    secureCodeExample: {
      c: 'snprintf(dest, sizeof(dest), "%s", src);',
      cpp: 'std::string dest = src;'
    },
    fixExplanation: 'Bounded string functions or managed std::string containers enforce buffer size limits.'
  }
];

/**
 * Detect duplicated code blocks across non-empty lines (3-line sliding window)
 */
const detectDuplication = (lines) => {
  const issues = [];
  const windowMap = new Map();
  const normalized = lines.map((l) => l.trim());

  for (let i = 0; i <= normalized.length - 3; i += 1) {
    const block = normalized.slice(i, i + 3);
    if (block.some((l) => l.length < 8 || l === '{' || l === '}')) continue;
    const sig = crypto.createHash('md5').update(block.join('\n')).digest('hex');
    if (windowMap.has(sig)) {
      const firstLine = windowMap.get(sig);
      if (i + 1 - firstLine >= 3) {
        issues.push({
          title: 'Duplicated Code Block Detected',
          category: 'duplication',
          severity: 'Medium',
          lineNumber: i + 1,
          affectedCode: lines.slice(i, i + 3).join('\n'),
          description: `3-line code block starting at line ${i + 1} duplicates logic from line ${firstLine}.`,
          suggestion: 'Extract the repeated logic into a reusable helper function or shared module.',
          optimizedCode: '// Extract repeated block into a shared helper function and call it from both locations.',
          verificationSource: 'static-analysis'
        });
        break; // Report primary duplication cleanly without flooding
      }
    } else {
      windowMap.set(sig, i + 1);
    }
  }
  return issues;
};

const analyzeCodeStatically = (sourceCode, language) => {
  const lang = (language || 'javascript').toLowerCase();
  const lines = sourceCode.split(/\r?\n/);
  const vulnerabilities = [];
  const codeIssues = [];

  let commentLines = 0;
  let longLinesCount = 0;

  // Line-by-line vulnerability & quality scan
  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();

    if (/^(\/\/|\/\*|\*|#|<!--)/.test(trimmed)) {
      commentLines += 1;
    }
    if (line.length > 120) {
      longLinesCount += 1;
    }

    // Check vulnerability rules
    for (const rule of VULNERABILITY_RULES) {
      if (rule.languages !== '*' && !rule.languages.includes(lang)) continue;
      if (rule.pattern.test(line)) {
        const alreadyLogged = vulnerabilities.some(
          (v) => v.title === rule.title && Math.abs(v.lineNumber - lineNum) <= 1
        );
        if (!alreadyLogged) {
          vulnerabilities.push({
            title: rule.title,
            owaspCategory: rule.owaspCategory,
            cweId: rule.cweId,
            severity: rule.severity,
            description: rule.description,
            affectedCode: line.trim().slice(0, 240),
            lineNumber: lineNum,
            riskExplanation: rule.riskExplanation,
            recommendation: rule.recommendation,
            secureCodeExample:
              rule.secureCodeExample[lang] ||
              Object.values(rule.secureCodeExample)[0] ||
              '',
            fixExplanation: rule.fixExplanation,
            verificationSource: 'static-analysis'
          });
        }
      }
    }

    // Quality checks
    if ((lang === 'javascript' || lang === 'typescript') && /\bvar\s+[a-zA-Z_$]/.test(line)) {
      codeIssues.push({
        title: 'Legacy "var" Declaration',
        category: 'style',
        severity: 'Low',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Using "var" introduces function-scoping bugs and hoisting surprises.',
        suggestion: 'Use "const" by default or "let" when reassignment is required.',
        optimizedCode: line.replace(/\bvar\b/, 'const').trim(),
        verificationSource: 'static-analysis'
      });
    }

    if ((lang === 'javascript' || lang === 'typescript') && /[^=!<>]==[^=]/.test(line) && !/===/.test(line)) {
      codeIssues.push({
        title: 'Loose Equality Operator (==)',
        category: 'error',
        severity: 'Medium',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Loose equality (==) performs implicit type coercion which can cause subtle logic bugs.',
        suggestion: 'Replace == with strict equality (===).',
        optimizedCode: line.replace(/([^=!<>])==([^=])/, '$1===$2').trim(),
        verificationSource: 'static-analysis'
      });
    }

    if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(line)) {
      codeIssues.push({
        title: 'Empty Catch Block Swallows Errors',
        category: 'error',
        severity: 'Medium',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Silently catching exceptions hides runtime failures and complicates debugging.',
        suggestion: 'Log the error or handle/rethrow it appropriately.',
        optimizedCode: 'catch (error) {\n  logger.error("Operation failed", error);\n  throw error;\n}',
        verificationSource: 'static-analysis'
      });
    }

    if ((lang === 'javascript' || lang === 'typescript') && /fs\.\w+Sync\s*\(/.test(line)) {
      codeIssues.push({
        title: 'Synchronous Filesystem Call Blocks Event Loop',
        category: 'inefficiency',
        severity: 'Medium',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Synchronous I/O blocks the Node.js event loop and degrades concurrency.',
        suggestion: 'Use async fs.promises methods with await.',
        optimizedCode: trimmed.replace('Sync', '').replace('fs.', 'await fs.promises.'),
        verificationSource: 'static-analysis'
      });
    }

    if (/TODO|FIXME|HACK/i.test(line)) {
      codeIssues.push({
        title: 'Unresolved Technical Debt Marker (TODO/FIXME)',
        category: 'smell',
        severity: 'Informational',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Code contains unresolved TODO/FIXME/HACK comments.',
        suggestion: 'Resolve or track technical debt in an issue tracker before production release.',
        optimizedCode: '',
        verificationSource: 'static-analysis'
      });
    }

    if (lang === 'python' && /^except\s*:/.test(trimmed)) {
      codeIssues.push({
        title: 'Bare "except:" Catches SystemExit & KeyboardInterrupt',
        category: 'error',
        severity: 'Medium',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'A bare except clause catches all exceptions including KeyboardInterrupt and SystemExit.',
        suggestion: 'Catch specific exception classes (e.g., except ValueError as exc:).',
        optimizedCode: 'except Exception as exc:\n    logger.exception("Unhandled error", exc_info=exc)',
        verificationSource: 'static-analysis'
      });
    }

    if (/(?:console\.log|System\.out\.println|var_dump|print_r)\s*\(/.test(line)) {
      codeIssues.push({
        title: 'Leftover Debug Output Statement',
        category: 'smell',
        severity: 'Low',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Debug print/console statements should not remain in production code paths.',
        suggestion: 'Remove debug output or replace with a structured logger with log levels.',
        optimizedCode: '// Replace with structured logger, e.g. logger.debug("Context", { id });',
        verificationSource: 'static-analysis'
      });
    }

    // Deep nesting heuristic (>= 16 leading spaces or >= 4 tabs)
    const leadingSpaces = line.match(/^(\s*)/)?.[1]?.replace(/\t/g, '    ').length || 0;
    if (leadingSpaces >= 16 && trimmed.length > 0 && !codeIssues.some((c) => c.title === 'Deeply Nested Control Flow')) {
      codeIssues.push({
        title: 'Deeply Nested Control Flow',
        category: 'smell',
        severity: 'Medium',
        lineNumber: lineNum,
        affectedCode: trimmed.slice(0, 180),
        description: 'Nesting depth of 4+ levels reduces readability and increases cyclomatic complexity.',
        suggestion: 'Use early returns (guard clauses) or extract inner blocks into well-named helper functions.',
        optimizedCode: '// Use guard clauses:\nif (!isValid) return null;',
        verificationSource: 'static-analysis'
      });
    }

    // Nested loop heuristic (loop inside indented block)
    if (leadingSpaces >= 4 && /^\s*(?:for|while)\s*\(/.test(line) && !codeIssues.some((c) => c.title === 'Potential O(n²) Nested Loop')) {
      const prevWindow = lines.slice(Math.max(0, idx - 8), idx).join('\n');
      if (/\b(?:for|while)\s*\(/.test(prevWindow)) {
        codeIssues.push({
          title: 'Potential O(n²) Nested Loop',
          category: 'inefficiency',
          severity: 'Medium',
          lineNumber: lineNum,
          affectedCode: trimmed.slice(0, 180),
          description: 'A loop appears nested inside another loop, which can cause quadratic time complexity on large inputs.',
          suggestion: 'Consider indexing lookup data in a Set/Map/HashMap to reduce lookup time to O(1).',
          optimizedCode: '// Pre-index inner collection in a Map/Set for O(n) total lookup',
          verificationSource: 'static-analysis'
        });
      }
    }
  });

  // Check file length / complexity heuristic
  if (lines.length > 150) {
    codeIssues.push({
      title: 'Large Monolithic File / Module',
      category: 'smell',
      severity: 'Low',
      lineNumber: 1,
      affectedCode: `File has ${lines.length} lines`,
      description: 'Large files often mix multiple responsibilities and are harder to test and maintain.',
      suggestion: 'Split into smaller, single-responsibility modules or helper functions.',
      optimizedCode: '',
      verificationSource: 'static-analysis'
    });
  }

  // Duplication detection
  const dupIssues = detectDuplication(lines);
  codeIssues.push(...dupIssues);

  const commentRatio = lines.length > 0 ? commentLines / lines.length : 0;

  const cleanCodingPractices = [];
  if (commentRatio < 0.05 && lines.length > 15) {
    cleanCodingPractices.push('Add concise docstrings/comments explaining non-obvious business logic and invariants.');
  }
  if (longLinesCount > 0) {
    cleanCodingPractices.push(`Wrap ${longLinesCount} line(s) exceeding 120 characters for better readability.`);
  }
  if (codeIssues.some((c) => c.category === 'error')) {
    cleanCodingPractices.push('Eliminate potential runtime bugs (strict equality, explicit exception handling).');
  }
  if (codeIssues.some((c) => c.category === 'duplication')) {
    cleanCodingPractices.push('Extract duplicated logic into shared, single-responsibility helper functions.');
  }
  if (codeIssues.some((c) => c.category === 'inefficiency')) {
    cleanCodingPractices.push('Replace blocking I/O and nested loops with async operations and indexed lookups (Map/Set).');
  }
  if (cleanCodingPractices.length === 0) {
    cleanCodingPractices.push('Code structure is clean; continue enforcing automated linting and unit tests.');
  }

  return {
    vulnerabilities,
    codeIssues: codeIssues.slice(0, 25),
    cleanCodingPractices,
    metrics: {
      lineCount: lines.length,
      commentLines,
      commentRatio,
      longLinesCount
    }
  };
};

module.exports = { analyzeCodeStatically };

