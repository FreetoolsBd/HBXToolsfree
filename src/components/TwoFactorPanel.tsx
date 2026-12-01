import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  formatTotpCode,
  generateTotpCode,
  parseTwoFactorLine,
  type ParsedTwoFactorEntry,
} from '../utils/totp';

interface TwoFactorPanelProps {
  copyTextToClipboard: (text: string) => Promise<boolean>;
}

type TwoFactorFilter = 'all' | 'invalid';

export default function TwoFactorPanel({ copyTextToClipboard }: TwoFactorPanelProps) {
  const [secretInput, setSecretInput] = useState<string>('');
  const [codesBySerial, setCodesBySerial] = useState<Record<number, string>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [timerStartMs, setTimerStartMs] = useState<number>(() => Date.now());
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [copiedSerial, setCopiedSerial] = useState<number | null>(null);
  const [filterMode, setFilterMode] = useState<TwoFactorFilter>('all');
  const [maskCodes, setMaskCodes] = useState<boolean>(false);

  const { entries, totalLines, validEntries, invalidCount, filteredEntries } = useMemo(() => {
    const nonEmptyLines = secretInput
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '');

    const parsed: ParsedTwoFactorEntry[] = nonEmptyLines.map((line, index) =>
      parseTwoFactorLine(line, index + 1)
    );

    const valid = parsed.filter((item) => item.secret !== null);
    const visible = parsed.filter((item) => {
      if (filterMode === 'invalid') {
        return item.secret === null;
      }
      return true;
    });

    return {
      entries: parsed,
      totalLines: parsed.length,
      validEntries: valid,
      invalidCount: parsed.length - valid.length,
      filteredEntries: visible,
    };
  }, [secretInput, filterMode]);

  const activeKeysSignature = useMemo(
    () => validEntries.map((entry) => `${entry.serial}:${entry.secret}`).join('|'),
    [validEntries]
  );

  const hasActiveSecrets = validEntries.length > 0;

  useEffect(() => {
    if (!activeKeysSignature) return;
    const now = Date.now();
    setTimerStartMs(now);
    setNowMs(now);
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeKeysSignature]);

  const currentSecond = Math.floor(nowMs / 1000);
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - timerStartMs) / 1000));

  useEffect(() => {
    let cancelled = false;

    async function computeAll() {
      if (validEntries.length === 0) {
        setCodesBySerial({});
        return;
      }

      const nextMap: Record<number, string> = {};
      await Promise.all(
        validEntries.map(async (entry) => {
          if (!entry.secret) return;
          try {
            const code = await generateTotpCode(entry.secret, nowMs, {
              digits: entry.digits,
              period: entry.period,
              algorithm: entry.algorithm,
            });
            nextMap[entry.serial] = code;
          } catch {
            // Ignore malformed crypto edge cases
          }
        })
      );

      if (!cancelled) {
        setCodesBySerial(nextMap);
      }
    }

    void computeAll();

    return () => {
      cancelled = true;
    };
  }, [validEntries, currentSecond]);

  const defaultRemainingSeconds = 30 - (elapsedSeconds % 30);
  const progressRatio = defaultRemainingSeconds / 30;
  const isExpiringSoon = defaultRemainingSeconds <= 5;

  const exportableCodes = useMemo(() => {
    return validEntries
      .map((entry) => codesBySerial[entry.serial])
      .filter((code): code is string => Boolean(code));
  }, [validEntries, codesBySerial]);

  const isSingleValidSpotlight =
    entries.length === 1 && validEntries.length === 1 && filterMode === 'all';
  const singleEntry = isSingleValidSpotlight ? validEntries[0] : null;
  const singleRawCode = singleEntry ? codesBySerial[singleEntry.serial] : undefined;
  const singleRemaining = singleEntry
    ? singleEntry.period - (elapsedSeconds % singleEntry.period)
    : defaultRemainingSeconds;

  const handleClear = () => {
    setSecretInput('');
    setCodesBySerial({});
    setCopiedAll(false);
    setCopiedSerial(null);
  };

  const handleCopyAll = async () => {
    if (exportableCodes.length === 0) return;
    const ok = await copyTextToClipboard(exportableCodes.join('\n'));
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleCopySingle = async (serial: number, code: string) => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopiedSerial(serial);
      window.setTimeout(() => {
        setCopiedSerial((prev) => (prev === serial ? null : prev));
      }, 1800);
    }
  };

  const handleDownloadTxt = () => {
    if (exportableCodes.length === 0) return;
    const blob = new Blob([exportableCodes.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'x-2fa-codes.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
      {/* Left Column: Compact Secret Key Input & Live Sync Cycle */}
      <section
        aria-labelledby="totp-input-heading"
        className="lg:col-span-5 flex flex-col justify-between gap-2.5 rounded-xl"
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="totp-input-heading"
              className="text-sm sm:text-base font-semibold text-[var(--text-main)] leading-snug"
            >
              2FA Secret Key
            </h2>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                disabled={secretInput.length === 0}
                className="min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f87171]"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div>
            <span className="inline-block px-2.5 py-1 rounded-lg bg-[var(--bn-bg)] border border-[var(--bn-border)] text-[var(--bn-text)] text-xs font-semibold">
              এখানে 2FA secret key দিন
            </span>
          </div>

          <div>
            <label htmlFor="totp-textarea" className="sr-only">
              Enter your 2FA secret key
            </label>
            <textarea
              id="totp-textarea"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              placeholder="Paste here"
              className="w-full h-[60px] sm:h-[82px] min-h-[56px] max-h-[180px] bg-[var(--bg-well)] border border-[var(--border-color)] focus:border-[var(--focus-ring)] focus:ring-1 focus:ring-[var(--focus-ring)] focus:outline-none rounded-xl p-2.5 text-xs sm:text-[13px] font-mono leading-relaxed text-[var(--text-main)] placeholder:font-sans placeholder:text-[var(--text-subtle)] resize-y transition-colors"
            />
          </div>
        </div>

        {/* Live 30s Sync Timer Bar (starts only after a valid 2FA key is entered) */}
        <div className="pt-2 border-t border-[var(--border-color)] flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] sm:text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>30s Code Cycle</span>
            </span>
            {hasActiveSecrets ? (
              <span
                className={`font-mono font-semibold tabular-nums ${
                  isExpiringSoon ? 'text-[var(--red-accent)]' : 'text-[var(--green-accent)]'
                }`}
              >
                {defaultRemainingSeconds}s remaining
              </span>
            ) : (
              <span className="font-mono font-medium text-[var(--text-subtle)]">
                Starts after key
              </span>
            )}
          </div>
          <div className="h-1 w-full bg-[var(--border-color)] rounded-full overflow-hidden">
            <div
              className={`h-full w-full origin-left transition-transform duration-300 ${
                !hasActiveSecrets
                  ? 'bg-[var(--text-subtle)]'
                  : isExpiringSoon
                    ? 'bg-[#dc2626]'
                    : 'bg-[#16a34a]'
              }`}
              style={{ transform: `scaleX(${hasActiveSecrets ? progressRatio : 0})` }}
            />
          </div>
        </div>
      </section>

      {/* Right Column: Compact Live 2FA Code Box */}
      <section
        aria-labelledby="totp-output-heading"
        className="lg:col-span-7 flex flex-col gap-2.5 lg:border-l lg:border-[var(--border-color)] lg:pl-8"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="totp-output-heading"
                className="text-sm sm:text-base font-semibold text-[var(--text-main)] leading-snug"
              >
                2FA Verification Code
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)] tabular-nums">
                <span>
                  Keys:{' '}
                  <strong className="font-semibold text-[var(--text-main)] font-mono">
                    {totalLines}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-[var(--text-divider)]">
                  ·
                </span>
                <span>
                  Active:{' '}
                  <strong className="font-semibold text-[var(--green-accent)] font-mono">
                    {validEntries.length}
                  </strong>
                </span>
                {invalidCount > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[var(--text-divider)]">
                      ·
                    </span>
                    <span>
                      Invalid:{' '}
                      <strong className="font-semibold text-[var(--red-accent)] font-mono">
                        {invalidCount}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {entries.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    disabled={exportableCodes.length === 0}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                  >
                    {copiedAll ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Copy All</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    disabled={exportableCodes.length === 0}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>.txt</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setMaskCodes((prev) => !prev)}
                aria-pressed={maskCodes}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  maskCodes
                    ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                    : 'border border-[var(--border-color)] bg-[var(--bg-well)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {maskCodes ? (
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

          {entries.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
              <div
                role="tablist"
                aria-label="Filter 2FA entries"
                className="inline-flex items-center gap-1 p-1 bg-[var(--bg-well)] border border-[var(--border-color)] rounded-full"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterMode === 'all'}
                  onClick={() => setFilterMode('all')}
                  className={`min-h-[28px] px-3 py-1 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  All ({entries.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterMode === 'invalid'}
                  onClick={() => setFilterMode('invalid')}
                  className={`min-h-[28px] px-3 py-1 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === 'invalid'
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  Invalid ({invalidCount})
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Compact Display Container */}
        <div className="min-h-[104px] sm:min-h-[128px] max-h-[220px] bg-[var(--bg-well)] border border-[var(--border-color)] rounded-xl overflow-y-auto flex flex-col transition-colors duration-200">
          {entries.length === 0 ? (
            <div className="flex-1 min-h-[104px] sm:min-h-[128px] flex flex-col items-center justify-center text-center px-3 py-3">
              <div className="w-7 h-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center mb-1.5">
                <Shield className="w-3.5 h-3.5 text-[var(--green-accent)]" aria-hidden="true" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[var(--text-main)]">
                Ready for 2FA Secret Key
              </p>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] mt-0.5 max-w-xs leading-snug">
                Paste a secret key to generate a live 6-digit code.
              </p>
            </div>
          ) : isSingleValidSpotlight && singleEntry ? (
            /* Compact Single-Key Spotlight View */
            <div className="flex-1 min-h-[104px] sm:min-h-[128px] flex flex-col items-center justify-center text-center px-3 py-3 gap-2">
              {singleEntry.label && (
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  {singleEntry.label}
                </p>
              )}

              <div className="px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-[220px]">
                <code className="block font-mono text-xl sm:text-2xl font-bold tracking-[0.18em] text-[var(--text-main)] tabular-nums select-all">
                  {singleRawCode
                    ? maskCodes
                      ? '••• •••'
                      : formatTotpCode(singleRawCode)
                    : '------'}
                </code>
                <p
                  className={`mt-1 text-[11px] font-mono font-medium tabular-nums ${
                    singleRemaining <= 5 ? 'text-[var(--red-accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  Refreshes in {singleRemaining}s
                </p>
              </div>

              {singleRawCode && (
                <button
                  type="button"
                  onClick={() => handleCopySingle(singleEntry.serial, singleRawCode)}
                  className="min-h-[32px] px-3.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                >
                  {copiedSerial === singleEntry.serial ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Code Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy 6-Digit Code</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="flex-1 min-h-[104px] sm:min-h-[128px] flex flex-col items-center justify-center text-center px-3 py-3">
              <p className="text-xs sm:text-sm font-medium text-[var(--text-main)]">
                No matching entries in this filter
              </p>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] mt-0.5">
                Switch back to All to inspect every entered secret.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]" aria-label="List of generated 2FA codes">
              {filteredEntries.map((entry) => {
                const rawCode = codesBySerial[entry.serial];
                const remaining = entry.period - (elapsedSeconds % entry.period);

                return (
                  <li
                    key={entry.serial}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      entry.secret !== null
                        ? 'hover:bg-[var(--bg-hover)]'
                        : 'bg-[#dc2626]/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-7 text-right font-mono text-xs text-[var(--text-subtle)] tabular-nums select-none shrink-0">
                        {entry.serial}.
                      </span>

                      {entry.secret !== null ? (
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <code className="font-mono text-base font-bold tracking-[0.14em] text-[var(--text-main)] tabular-nums select-all">
                            {rawCode
                              ? maskCodes
                                ? '••• •••'
                                : formatTotpCode(rawCode)
                              : '------'}
                          </code>
                          {entry.label && (
                            <span className="text-xs text-[var(--text-muted)] truncate">
                              {entry.label}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--red-accent)] font-medium">
                          <AlertCircle
                            className="w-3.5 h-3.5 text-[#dc2626] shrink-0"
                            aria-hidden="true"
                          />
                          <span>Invalid 2FA secret key on this line</span>
                        </span>
                      )}
                    </div>

                    {entry.secret !== null && rawCode && (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            remaining <= 5 ? 'text-[var(--red-accent)] font-semibold' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {remaining}s
                        </span>

                        <button
                          type="button"
                          onClick={() => handleCopySingle(entry.serial, rawCode)}
                          aria-label={`Copy 2FA code from line ${entry.serial}`}
                          className="min-h-[30px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 bg-[#15803d] hover:bg-[#166534] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
                        >
                          {copiedSerial === entry.serial ? (
                            <>
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
