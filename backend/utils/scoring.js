/**
 * Transparent, deterministic security & code quality scoring methodology.
 *
 * Security Score (0-100):
 *   Starts at 100.
 *   Deductions per vulnerability by severity:
 *     - Critical: -25 (cap -75)
 *     - High: -15 (cap -45)
 *     - Medium: -8 (cap -32)
 *     - Low: -3 (cap -15)
 *     - Informational: -1 (cap -5)
 *   Clamped to [0, 100].
 *
 * Code Quality Score (0-100):
 *   Starts at 100.
 *   Deductions for code review issues (errors, code smells, inefficiencies, duplication):
 *     - Error: -12
 *     - Inefficiency: -8
 *     - Duplication: -7
 *     - Code Smell: -5
 *     - Style/Best Practice: -3
 *   Minor bonus (+2) if comments/docstrings are present and functions are concise, clamped to [0, 100].
 */

const SEVERITY_WEIGHTS = {
  Critical: 25,
  High: 15,
  Medium: 8,
  Low: 3,
  Informational: 1
};

const SEVERITY_CAPS = {
  Critical: 75,
  High: 45,
  Medium: 32,
  Low: 15,
  Informational: 5
};

const QUALITY_WEIGHTS = {
  error: 12,
  inefficiency: 8,
  duplication: 7,
  smell: 5,
  style: 3
};

const calculateScores = (vulnerabilities = [], codeIssues = [], codeMetrics = {}) => {
  const counts = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
    Informational: 0
  };

  for (const v of vulnerabilities) {
    const sev = SEVERITY_WEIGHTS[v.severity] !== undefined ? v.severity : 'Low';
    counts[sev] += 1;
  }

  let securityDeduction = 0;
  for (const [sev, count] of Object.entries(counts)) {
    const raw = count * SEVERITY_WEIGHTS[sev];
    securityDeduction += Math.min(raw, SEVERITY_CAPS[sev]);
  }

  const securityScore = Math.max(0, Math.min(100, Math.round(100 - securityDeduction)));

  let qualityDeduction = 0;
  for (const issue of codeIssues) {
    const cat = (issue.category || 'smell').toLowerCase();
    qualityDeduction += QUALITY_WEIGHTS[cat] ?? 5;
  }

  // Long file or very high average line length slight penalty
  if (codeMetrics.longLinesCount > 5) {
    qualityDeduction += 4;
  }

  let qualityBonus = 0;
  if (codeMetrics.commentRatio >= 0.08 && codeIssues.length <= 2) {
    qualityBonus = 2;
  }

  const codeQualityScore = Math.max(0, Math.min(100, Math.round(100 - qualityDeduction + qualityBonus)));

  return {
    securityScore,
    codeQualityScore,
    severityCounts: counts,
    methodology: {
      securityFormula: '100 - min(sum(severity_weight * count), per_severity_cap)',
      severityWeights: SEVERITY_WEIGHTS,
      qualityWeights: QUALITY_WEIGHTS
    }
  };
};

module.exports = {
  SEVERITY_WEIGHTS,
  QUALITY_WEIGHTS,
  calculateScores
};

