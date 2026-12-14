import { useRef } from 'react';
import Editor from '@monaco-editor/react';
import { Upload, Sparkles, FileCode2, FolderArchive } from 'lucide-react';
import { LANGUAGES, SAMPLE_SNIPPETS, detectLanguageFromFilename } from '../utils/constants';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

export default function CodeEditorPanel({
  code,
  onChangeCode,
  language,
  onChangeLanguage,
  projectName,
  onChangeProjectName,
  fileName,
  onChangeFileName,
  onFileSelected,
  height = '380px'
}) {
  const fileInputRef = useRef(null);
  const zipInputRef = useRef(null);
  const { isDark } = useTheme();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isZip = file.name.toLowerCase().endsWith('.zip');
    const maxBytes = isZip ? 5 * 1024 * 1024 : 512 * 1024;

    if (file.size > maxBytes) {
      toast.error(isZip ? 'ZIP archive exceeds the 5 MB maximum limit.' : 'File exceeds the 512 KB maximum limit.');
      return;
    }

    if (isZip) {
      if (onChangeFileName) onChangeFileName(file.name);
      if (onChangeProjectName && (!projectName || projectName === 'Untitled Snippet' || projectName === 'Code Quality Review' || projectName === 'OWASP Security Audit')) {
        onChangeProjectName(file.name.replace(/\.zip$/i, ''));
      }
      if (onFileSelected) onFileSelected(file);
      onChangeCode(
        `// ZIP Archive Ready: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)\n// Click the Run / Scan button above to extract & analyze all supported source files in memory.`
      );
      toast.success(`Attached ZIP archive: ${file.name}`);
      e.target.value = '';
      return;
    }

    const detected = detectLanguageFromFilename(file.name);
    if (!detected) {
      toast.error('Unsupported file extension. Supported: .js, .ts, .py, .java, .c, .cpp, .php, .zip');
      return;
    }

    onChangeLanguage(detected);
    if (onChangeFileName) onChangeFileName(file.name);
    if (onChangeProjectName && (!projectName || projectName === 'Untitled Snippet')) {
      onChangeProjectName(file.name.replace(/\.[^.]+$/, ''));
    }

    if (onFileSelected) {
      onFileSelected(file);
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onChangeCode(ev.target.result);
        toast.success(`Loaded ${file.name} (${detected.toUpperCase()})`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const loadSample = () => {
    const sample = SAMPLE_SNIPPETS[language] || SAMPLE_SNIPPETS.javascript;
    onChangeCode(sample);
    if (onChangeProjectName) onChangeProjectName(`Sample ${language.toUpperCase()} Audit`);
    toast.success(`Loaded sample ${language.toUpperCase()} snippet`);
  };

  const monacoLang = LANGUAGES.find((l) => l.value === language)?.monaco || 'javascript';

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 text-cyan-400">
            <FileCode2 className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Source Workspace</span>
          </div>
          <input
            type="text"
            value={projectName}
            onChange={(e) => onChangeProjectName(e.target.value)}
            placeholder="Project or module name"
            className="input-cyber max-w-[220px] py-1.5 text-xs"
          />
          <select
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value)}
            className="input-cyber max-w-[150px] py-1.5 text-xs"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={loadSample} className="btn-secondary py-1.5 px-3 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            Load Sample
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            Upload File
          </button>
          <button
            type="button"
            onClick={() => zipInputRef.current?.click()}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            <FolderArchive className="w-3.5 h-3.5 text-purple-400" />
            Upload ZIP
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".js,.jsx,.mjs,.cjs,.ts,.tsx,.py,.java,.c,.h,.cpp,.cc,.cxx,.hpp,.php,.cs,.go,.rs,.rb,.kt,.kts,.swift,.scala,.sql,.sh,.bash,.zsh,.ps1,.html,.htm,.css,.scss,.yml,.yaml,.json,.xml,.toml,.ini,.conf,.txt,.dart,.r,.lua,.pl,.zip"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {fileName && (
        <div className="px-4 py-1.5 bg-slate-950/80 border-b border-slate-800/60 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Active file: <code className="text-cyan-300">{fileName}</code></span>
          <span>{code.split(/\r?\n/).length} lines</span>
        </div>
      )}

      <div className="bg-white dark:bg-[#1e1e1e]">
        <Editor
          height={height}
          language={monacoLang}
          theme={isDark ? 'vs-dark' : 'light'}
          value={code}
          onChange={(val) => onChangeCode(val ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', monospace",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 14, bottom: 14 },
            tabSize: 2
          }}
        />
      </div>
    </div>
  );
}

