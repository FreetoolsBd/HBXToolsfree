import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Gift,
  KeyRound,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import TwoFactorPanel from './components/TwoFactorPanel';
import UsNameGeneratorPanel from './components/UsNameGeneratorPanel';
import HbxLogo from './components/HbxLogo';
import WelcomeModal from './components/WelcomeModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

interface ExtractedRow {
  serial: number;
  rawLine: string;
  token: string | null;
  isDuplicate: boolean;
}

type FilterMode = 'all' | 'missing';
type ActiveToolTab = 'extractor' | '2fa' | 'us-name';
type AppTheme = 'black' | 'white';

const AUTH_TOKEN_REGEX = /auth_token=([^;\s]+)/;
const NETSCAPE_TOKEN_REGEX = /\tauth_token\t([^\s\r\n]+)/;
const JSON_PAIR_TOKEN_REGEX = /"name"\s*:\s*"auth_token"[\s\S]*?"value"\s*:\s*"([^"]+)"/;
const JSON_KEY_TOKEN_REGEX = /"auth_token"\s*:\s*"([^"]+)"/;

function extractAuthTokenFromLine(line: string): string | null {
  const standardMatch = line.match(AUTH_TOKEN_REGEX);
  if (standardMatch && standardMatch[1]) {
    return standardMatch[1].replace(/^"|"$/g, '').trim();
  }

  const netscapeMatch = line.match(NETSCAPE_TOKEN_REGEX);
  if (netscapeMatch && netscapeMatch[1]) {
    return netscapeMatch[1].trim();
  }

  const jsonPairMatch = line.match(JSON_PAIR_TOKEN_REGEX);
  if (jsonPairMatch && jsonPairMatch[1]) {
    return jsonPairMatch[1].trim();
  }

  const jsonKeyMatch = line.match(JSON_KEY_TOKEN_REGEX);
  if (jsonKeyMatch && jsonKeyMatch[1]) {
    return jsonKeyMatch[1].trim();
  }

  return null;
}

function maskToken(token: string): string {
  if (token.length <= 12) {
    return '••••••••••••';
  }
  return `${token.slice(0, 6)}••••••••••••${token.slice(-6)}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below when clipboard permission is blocked in embedded frames
    }
  }

  try {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.left = '-9999px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [cookieInput, setCookieInput] = useState<string>('');
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [copiedSerial, setCopiedSerial] = useState<number | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [deduplicate, setDeduplicate] = useState<boolean>(false);
  const [maskTokens, setMaskTokens] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveToolTab>('extractor');
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(true);
  const [hasUnlockedTools, setHasUnlockedTools] = useState<boolean>(false);
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = window.localStorage.getItem('x-extractor-theme');
      return saved === 'white' ? 'white' : 'black';
    } catch {
      return 'black';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'white') {
      root.setAttribute('data-theme', 'white');
    } else {
      root.removeAttribute('data-theme');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'white' ? '#f4f6f8' : '#0a0a0a');
    }
    try {
      window.localStorage.setItem('x-extractor-theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const {
    rows,
    totalLines,
    validCount,
    missingCount,
    duplicateCount,
    exportTokens,
    filteredRows,
  } = useMemo(() => {
    const nonEmptyLines = cookieInput
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '');

    const seenTokens = new Set<string>();
    let duplicates = 0;

    const parsedRows: ExtractedRow[] = nonEmptyLines.map((line, index) => {
      const token = extractAuthTokenFromLine(line);
      let isDuplicate = false;

      if (token !== null) {
        if (seenTokens.has(token)) {
          isDuplicate = true;
          duplicates += 1;
        } else {
          seenTokens.add(token);
        }
      }

      return {
        serial: index + 1,
        rawLine: line,
        token,
        isDuplicate,
      };
    });

    const validRows = parsedRows.filter(
      (row): row is ExtractedRow & { token: string } => row.token !== null
    );

    const activeValidRows = deduplicate
      ? validRows.filter((row) => !row.isDuplicate)
      : validRows;

    const visibleRows = parsedRows.filter((row) => {
      if (filterMode === 'missing') {
        return row.token === null;
      }
      if (deduplicate && row.isDuplicate) {
        return false;
      }
      return true;
    });

    return {
      rows: parsedRows,
      totalLines: parsedRows.length,
      validCount: activeValidRows.length,
      missingCount: parsedRows.length - validRows.length,
      duplicateCount: duplicates,
      exportTokens: activeValidRows,
      filteredRows: visibleRows,
    };
  }, [cookieInput, deduplicate, filterMode]);

  const handleClear = () => {
    setCookieInput('');
    setCopiedAll(false);
    setCopiedSerial(null);
  };

  const handleCopyAll = async () => {
    if (exportTokens.length === 0) return;
    const ok = await copyTextToClipboard(exportTokens.map((r) => r.token).join('\n'));
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleCopySingle = async (serial: number, token: string) => {
    const ok = await copyTextToClipboard(token);
    if (ok) {
      setCopiedSerial(serial);
      window.setTimeout(() => {
        setCopiedSerial((prev) => (prev === serial ? null : prev));
      }, 1800);
    }
  };

  const handleDownloadTxt = () => {
    if (exportTokens.length === 0) return;
    const content = exportTokens.map((r) => r.token).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'x-auth-tokens.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    if (exportTokens.length === 0) return;
    const header = 'Serial,Auth Token';
    const lines = exportTokens.map((r) => `${r.serial},"${r.token.replace(/"/g, '""')}"`);
    const content = [header, ...lines].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'x-auth-tokens.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadHtml = async () => {
    try {
      const response = await fetch('./twitter-x-token-extractor.html');
      if (!response.ok) return;
      const htmlContent = await response.text();
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'hbx-tools.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore transient download cancellation
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col transition-colors duration-200">
      {/* Minimalist Header */}
      <header className="border-b border-[var(--border-color)] bg-[var(--bg-header)] backdrop-blur-sm transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowWelcomeModal(true)}
            title="About HBX Tools"
            className="flex items-center gap-2 sm:gap-3 min-w-0 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg"
          >
            <HbxLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform duration-150 group-hover:scale-105" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <h1 className="text-sm sm:text-lg font-bold tracking-tight text-[var(--text-main)] truncate leading-tight">
                  HBX Tools
                </h1>
                <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-xs font-extrabold tracking-wide uppercase bg-[var(--brand-pill-bg)] border border-[var(--brand-pill-border)] text-[var(--brand-pill-text)] whitespace-nowrap shrink-0">
                  HBX Marketing
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] font-medium text-[var(--text-muted)] truncate leading-tight">
                Official X Cookie &amp; 2FA Suite
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Black / White Theme Switcher */}
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center p-0.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-well)] shrink-0"
            >
              <button
                type="button"
                onClick={() => setTheme('black')}
                aria-pressed={theme === 'black'}
                title="Black (Dark Mode)"
                className={`min-h-[30px] px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  theme === 'black'
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Moon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Black</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('white')}
                aria-pressed={theme === 'white'}
                title="White (Light Mode)"
                className={`min-h-[30px] px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  theme === 'white'
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Sun className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>White</span>
              </button>
            </div>

            {/* Download Standalone HTML File Button */}
            <button
              type="button"
              onClick={handleDownloadHtml}
              title="Download standalone HTML file"
              className="min-h-[34px] px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Download HTML</span>
              <span className="sm:hidden">HTML</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6">
        {/* Top Highlighted Info & Free Tools Channel Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <section
            role="status"
            aria-label="Security Notice"
            className="rounded-xl border border-[var(--sec-border)] bg-[var(--sec-bg)] px-4 py-2.5 flex items-center gap-2.5"
          >
            <ShieldCheck
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#00ba7c] shrink-0"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm font-medium text-[var(--sec-text)] leading-snug">
              100% Private — Runs locally in your browser.
            </p>
          </section>

          <a
            href="https://t.me/hbx_backup"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-[var(--free-banner-border)] bg-[var(--free-banner-bg)] hover:bg-[var(--free-banner-hover)] hover:border-[#facc15] px-4 py-2.5 flex items-center justify-between gap-3 transition-all group no-underline shadow-[0_0_16px_rgba(245,158,11,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--free-banner-icon)] shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-[var(--free-banner-text)] group-hover:text-[var(--text-main)] truncate">
                Join here to get more free tools
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-[#facc15] to-[#f59e0b] group-hover:from-[#fde047] group-hover:to-[#fbbf24] text-[#09090b] text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 shadow-[0_0_14px_rgba(250,204,21,0.35)]">
              <span>Join Free</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </span>
          </a>
        </div>

        {/* Pill-Shaped Tab Container & In-App Install Prompt */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3">
          <div
            role="tablist"
            aria-label="Tool Switcher"
            className="inline-flex items-center gap-1 p-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-full max-w-full overflow-x-auto transition-colors duration-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'extractor'}
              onClick={() => setActiveTab('extractor')}
              className={`min-h-[38px] px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                activeTab === 'extractor'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                  : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>Token Extractor</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === '2fa'}
              onClick={() => setActiveTab('2fa')}
              className={`min-h-[38px] px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                activeTab === '2fa'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                  : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>2FA Code</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'us-name'}
              onClick={() => setActiveTab('us-name')}
              className={`min-h-[38px] px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                activeTab === 'us-name'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                  : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>US Names</span>
            </button>
          </div>
          <PWAInstallButton />
        </div>

        {/* Content Card Below Tabs */}
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-5 sm:p-6 flex flex-col transition-colors duration-200">
          {/* Tab 1: Token Extractor */}
          <div
            className={
              activeTab === 'extractor'
                ? 'tab-panel-animate grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch'
                : 'hidden'
            }
          >
            {/* Left Column: Cookie Input */}
            <section
              aria-labelledby="input-heading"
              className="flex flex-col gap-4 rounded-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="input-heading"
                    className="text-lg font-semibold text-[var(--text-main)] leading-snug"
                  >
                    Cookies Input
                  </h2>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={cookieInput.length === 0}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f87171]"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              <div>
                <span className="inline-block px-3 py-1.5 rounded-lg bg-[var(--bn-bg)] border border-[var(--bn-border)] text-[var(--bn-text)] text-sm font-semibold">
                  এখানে cookie paste করুন
                </span>
              </div>

              <div className="relative flex flex-col rounded-xl bg-[var(--bg-well)] border border-[var(--border-color)] focus-within:border-[var(--focus-ring)] focus-within:ring-1 focus-within:ring-[var(--focus-ring)] transition-colors">
                <label htmlFor="cookie-textarea" className="sr-only">
                  Paste your Twitter (X) cookies here
                </label>
                {cookieInput.length === 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20"
                  >
                    <HbxLogo className="w-16 h-16 sm:w-20 sm:h-20" />
                  </div>
                )}
                <textarea
                  id="cookie-textarea"
                  value={cookieInput}
                  onChange={(e) => setCookieInput(e.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Paste here"
                  className="relative z-10 w-full h-[150px] sm:h-[190px] lg:h-[240px] bg-transparent focus:outline-none rounded-xl p-3.5 sm:p-4 text-xs sm:text-[13px] font-mono leading-relaxed text-[var(--text-main)] placeholder:font-sans placeholder:text-[var(--text-subtle)] resize-y"
                />
              </div>
            </section>

            {/* Right Column: Extracted Tokens Output */}
            <section
              aria-labelledby="output-heading"
              className="flex flex-col gap-4 lg:border-l lg:border-[var(--border-color)] lg:pl-8"
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2
                      id="output-heading"
                      className="text-lg font-semibold text-[var(--text-main)] leading-snug"
                    >
                      Extracted Tokens
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--text-muted)] tabular-nums">
                      <span>
                        Total Lines:{' '}
                        <strong className="font-semibold text-[var(--text-main)] font-mono">
                          {totalLines}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-[var(--text-divider)]">
                        ·
                      </span>
                      <span>
                        Tokens Found:{' '}
                        <strong className="font-semibold text-[var(--green-accent)] font-mono">
                          {validCount}
                        </strong>
                      </span>
                      {missingCount > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[var(--text-divider)]">
                            ·
                          </span>
                          <span>
                            Missing:{' '}
                            <strong className="font-semibold text-[var(--red-accent)] font-mono">
                              {missingCount}
                            </strong>
                          </span>
                        </>
                      )}
                      {duplicateCount > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[var(--text-divider)]">
                            ·
                          </span>
                          <span>
                            Duplicates:{' '}
                            <strong className="font-semibold text-[var(--text-main)] font-mono">
                              {duplicateCount}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: Green */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyAll}
                      disabled={exportTokens.length === 0}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                    >
                      {copiedAll ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Copy All</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadTxt}
                      disabled={exportTokens.length === 0}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                    >
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>.txt</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      disabled={exportTokens.length === 0}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                    >
                      <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>.csv</span>
                    </button>
                  </div>
                </div>

                {/* Filter & Privacy Controls Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
                  <div
                    role="tablist"
                    aria-label="Filter extracted lines"
                    className="inline-flex items-center gap-1 p-1 bg-[var(--bg-well)] border border-[var(--border-color)] rounded-full"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterMode === 'all'}
                      onClick={() => setFilterMode('all')}
                      className={`min-h-[30px] px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        filterMode === 'all'
                          ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      All ({rows.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterMode === 'missing'}
                      onClick={() => setFilterMode('missing')}
                      className={`min-h-[30px] px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        filterMode === 'missing'
                          ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      Missing ({missingCount})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDeduplicate((prev) => !prev)}
                      aria-pressed={deduplicate}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        deduplicate
                          ? 'bg-[#15803d] hover:bg-[#166534] text-white'
                          : 'border border-[var(--border-color)] bg-[var(--bg-well)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {deduplicate ? 'Unique Only: On' : 'Remove Duplicates'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMaskTokens((prev) => !prev)}
                      aria-pressed={maskTokens}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        maskTokens
                          ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                          : 'border border-[var(--border-color)] bg-[var(--bg-well)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {maskTokens ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Masked</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Mask</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Results Area */}
              <div className="flex-1 min-h-[200px] lg:min-h-[240px] max-h-[420px] bg-[var(--bg-well)] border border-[var(--border-color)] rounded-xl overflow-y-auto transition-colors duration-200">
                {rows.length === 0 ? (
                  <div className="h-full min-h-[200px] lg:min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-8">
                    <div className="w-11 h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center mb-3">
                      <KeyRound
                        className="w-5 h-5 text-[var(--green-accent)]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-[15px] font-medium text-[var(--text-main)]">
                      No tokens extracted yet
                    </p>
                    <p className="text-sm text-[var(--text-muted)] mt-1 max-w-sm leading-relaxed">
                      Paste your cookies on the left to extract auth_token values in exact serial order.
                    </p>
                  </div>
                ) : filteredRows.length === 0 ? (
                  <div className="h-full min-h-[340px] lg:min-h-[410px] flex flex-col items-center justify-center text-center px-6 py-10">
                    <p className="text-[15px] font-medium text-[var(--text-main)]">
                      No matching lines in this filter
                    </p>
                    <p className="text-sm text-[var(--text-muted)] mt-1">
                      Switch back to All to inspect every pasted line.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-color)]" aria-label="List of extracted tokens">
                    {filteredRows.map((row) => (
                      <li
                        key={row.serial}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          row.token !== null ? 'hover:bg-[var(--bg-hover)]' : 'bg-[#dc2626]/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-8 text-right font-mono text-xs text-[var(--text-subtle)] tabular-nums select-none shrink-0">
                            {row.serial}.
                          </span>

                          {row.token !== null ? (
                            <code className="font-mono text-xs sm:text-[13px] text-[var(--text-main)] truncate select-all">
                              {maskTokens ? maskToken(row.token) : row.token}
                            </code>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[var(--red-accent)] font-medium">
                              <AlertCircle
                                className="w-4 h-4 text-[#dc2626] shrink-0"
                                aria-hidden="true"
                              />
                              <span>No auth_token found on this line</span>
                            </span>
                          )}
                        </div>

                        {row.token !== null && (
                          <button
                            type="button"
                            onClick={() => handleCopySingle(row.serial, row.token!)}
                            aria-label={`Copy token from line ${row.serial}`}
                            className="min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                          >
                            {copiedSerial === row.serial ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {exportTokens.length > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)] pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--text-subtle)]" aria-hidden="true" />
                    <span>
                      Only valid {deduplicate ? 'unique ' : ''}tokens are included when copying or downloading{maskTokens ? ' (even while masked)' : ''}.
                    </span>
                  </span>
                </div>
              )}
            </section>
          </div>

          {/* Tab 2: 2FA Code Generator */}
          <div className={activeTab === '2fa' ? 'tab-panel-animate flex flex-col' : 'hidden'}>
            <TwoFactorPanel copyTextToClipboard={copyTextToClipboard} />
          </div>

          {/* Tab 3: Random US Name Generator */}
          <div className={activeTab === 'us-name' ? 'tab-panel-animate flex flex-col' : 'hidden'}>
            <UsNameGeneratorPanel copyTextToClipboard={copyTextToClipboard} />
          </div>
        </div>
      </main>

      <WelcomeModal
        isOpen={showWelcomeModal}
        hasUnlocked={hasUnlockedTools}
        onUnlock={() => setHasUnlockedTools(true)}
        onClose={() => setShowWelcomeModal(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
