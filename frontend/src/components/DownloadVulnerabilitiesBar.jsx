import { useState } from 'react';
import { FileSpreadsheet, FileJson, FileText } from 'lucide-react';
import { reportAPI } from '../services/api';
import toast from 'react-hot-toast';

const csvEscape = (value) => {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  return `"${str.replace(/"/g, '""')}"`;
};

const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default function DownloadVulnerabilitiesBar({ scan }) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  if (!scan) return null;

  const safeName = (scan.projectName || 'security_scan')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 48);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await reportAPI.downloadPdf(scan._id);
      triggerBlobDownload(
        new Blob([res.data], { type: 'application/pdf' }),
        `${safeName}_vulnerabilities_report.pdf`
      );
      toast.success('PDF vulnerability report downloaded');
    } catch {
      toast.error('Failed to download PDF report');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCsv = () => {
    const vulns = scan.vulnerabilities || [];
    const headers = [
      'Title',
      'Severity',
      'OWASP Category',
      'CWE',
      'Line',
      'Source',
      'Description',
      'Affected Code',
      'Risk Explanation',
      'Recommendation',
      'Secure Code Example'
    ];

    const rows = vulns.map((v) =>
      [
        v.title,
        v.severity,
        v.owaspCategory,
        v.cweId,
        v.lineNumber,
        v.verificationSource,
        v.description,
        v.affectedCode,
        v.riskExplanation,
        v.recommendation,
        v.secureCodeExample
      ]
        .map(csvEscape)
        .join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    triggerBlobDownload(
      new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
      `${safeName}_vulnerabilities.csv`
    );
    toast.success(`Exported ${vulns.length} vulnerabilities to CSV`);
  };

  const handleDownloadJson = () => {
    const payload = {
      projectName: scan.projectName,
      fileName: scan.fileName,
      language: scan.language,
      scannedAt: scan.createdAt,
      securityScore: scan.securityScore,
      codeQualityScore: scan.codeQualityScore,
      severityCounts: scan.severityCounts,
      totalVulnerabilities: scan.totalVulnerabilities,
      vulnerabilities: scan.vulnerabilities || []
    };

    triggerBlobDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      `${safeName}_vulnerabilities.json`
    );
    toast.success('Exported vulnerabilities to JSON');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={downloadingPdf}
        className="btn-secondary py-1.5 px-3 text-xs"
        title="Download full PDF audit report"
      >
        <FileText className="w-3.5 h-3.5 text-cyan-400" />
        {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
      </button>

      <button
        type="button"
        onClick={handleDownloadCsv}
        className="btn-secondary py-1.5 px-3 text-xs"
        title="Download vulnerabilities as CSV spreadsheet"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
        Download CSV
      </button>

      <button
        type="button"
        onClick={handleDownloadJson}
        className="btn-secondary py-1.5 px-3 text-xs"
        title="Download vulnerabilities as JSON"
      >
        <FileJson className="w-3.5 h-3.5 text-purple-400" />
        Download JSON
      </button>
    </div>
  );
}
