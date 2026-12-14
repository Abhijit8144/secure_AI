const mongoose = require('mongoose');

const vulnerabilitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    owaspCategory: { type: String, default: 'OWASP Top 10' },
    cweId: { type: String, default: '' },
    severity: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low', 'Informational'],
      required: true
    },
    description: { type: String, required: true },
    affectedCode: { type: String, default: '' },
    lineNumber: { type: Number, default: 1 },
    riskExplanation: { type: String, required: true },
    recommendation: { type: String, required: true },
    secureCodeExample: { type: String, default: '' },
    fixExplanation: { type: String, default: '' },
    verificationSource: {
      type: String,
      enum: ['static-analysis', 'ai-advisory'],
      default: 'static-analysis'
    }
  },
  { _id: true }
);

const codeIssueSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['error', 'smell', 'inefficiency', 'duplication', 'style'],
      default: 'smell'
    },
    severity: {
      type: String,
      enum: ['High', 'Medium', 'Low', 'Informational'],
      default: 'Low'
    },
    lineNumber: { type: Number, default: 1 },
    affectedCode: { type: String, default: '' },
    description: { type: String, required: true },
    suggestion: { type: String, required: true },
    optimizedCode: { type: String, default: '' },
    verificationSource: {
      type: String,
      enum: ['static-analysis', 'ai-advisory'],
      default: 'static-analysis'
    }
  },
  { _id: true }
);

const scanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    projectName: {
      type: String,
      trim: true,
      default: 'Untitled Snippet',
      maxlength: 120
    },
    fileName: {
      type: String,
      trim: true,
      default: 'snippet',
      maxlength: 160
    },
    language: {
      type: String,
      enum: [
        'javascript',
        'typescript',
        'python',
        'java',
        'c',
        'cpp',
        'php',
        'csharp',
        'go',
        'rust',
        'ruby',
        'kotlin',
        'swift',
        'scala',
        'sql',
        'shell',
        'html',
        'css',
        'yaml',
        'json',
        'other'
      ],
      required: true,
      index: true
    },
    scanType: {
      type: String,
      enum: ['full', 'security', 'review'],
      default: 'full'
    },
    sourceCode: {
      type: String,
      required: true
    },
    lineCount: {
      type: Number,
      default: 0
    },
    securityScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    codeQualityScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    severityCounts: {
      Critical: { type: Number, default: 0 },
      High: { type: Number, default: 0 },
      Medium: { type: Number, default: 0 },
      Low: { type: Number, default: 0 },
      Informational: { type: Number, default: 0 }
    },
    totalVulnerabilities: {
      type: Number,
      default: 0
    },
    vulnerabilities: [vulnerabilitySchema],
    codeIssues: [codeIssueSchema],
    aiSummary: {
      status: {
        type: String,
        enum: ['completed', 'disabled', 'rate_limited', 'error'],
        default: 'disabled'
      },
      provider: { type: String, default: '' },
      model: { type: String, default: '' },
      overview: { type: String, default: '' },
      cleanCodingPractices: [{ type: String }],
      optimizedFullCode: { type: String, default: '' },
      errorMessage: { type: String, default: '' }
    },
    status: {
      type: String,
      enum: ['completed', 'failed'],
      default: 'completed'
    },
    durationMs: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

scanSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Scan', scanSchema);

