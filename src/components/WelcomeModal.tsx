import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Gift,
  KeyRound,
  Send,
  Shield,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import HbxLogo from './HbxLogo';

const TELEGRAM_CHANNEL_URL = 'https://t.me/hbx_marketiing';
const FREE_TOOLS_BACKUP_URL = 'https://t.me/hbx_backup';

interface WelcomeModalProps {
  isOpen: boolean;
  hasUnlocked: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

export default function WelcomeModal({
  isOpen,
  hasUnlocked,
  onUnlock,
  onClose,
}: WelcomeModalProps) {
  const [channelClicked, setChannelClicked] = useState<boolean>(false);
  const clickedAtRef = useRef<number | null>(null);

  const canDismiss = hasUnlocked || channelClicked;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && canDismiss) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, canDismiss, onClose]);

  useEffect(() => {
    if (!isOpen || !channelClicked || hasUnlocked) return;

    const handleReturnToApp = () => {
      if (document.visibilityState === 'hidden') return;
      if (clickedAtRef.current && Date.now() - clickedAtRef.current >= 1200) {
        onUnlock();
        onClose();
      }
    };

    window.addEventListener('focus', handleReturnToApp);
    document.addEventListener('visibilitychange', handleReturnToApp);
    return () => {
      window.removeEventListener('focus', handleReturnToApp);
      document.removeEventListener('visibilitychange', handleReturnToApp);
    };
  }, [isOpen, channelClicked, hasUnlocked, onUnlock, onClose]);

  if (!isOpen) return null;

  const handleJoinClick = () => {
    clickedAtRef.current = Date.now();
    setChannelClicked(true);
  };

  const handleEnterTools = () => {
    onUnlock();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--modal-backdrop)] backdrop-blur-sm modal-backdrop-animate"
      onClick={() => {
        if (canDismiss) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-2xl modal-card-animate max-h-[92vh] overflow-y-auto transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button (enabled after channel step or once unlocked) */}
        {canDismiss && (
          <button
            type="button"
            onClick={handleEnterTools}
            aria-label="Close welcome popup"
            className="absolute top-4 right-4 w-8 h-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg-well)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--border-hover)] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {/* Brand Identity */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3.5">
            <div className="absolute -inset-2 rounded-full bg-[#38bdf8]/15 blur-md pointer-events-none" />
            <HbxLogo className="relative w-16 h-16" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wider uppercase bg-[var(--brand-pill-bg)] border border-[var(--brand-pill-border)] text-[var(--brand-pill-text)] shadow-xs mb-2">
            HBX Marketing
          </span>

          <h2
            id="welcome-modal-title"
            className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-main)]"
          >
            Welcome to HBX Tools
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            Official toolkit by <strong className="text-[var(--text-main)] font-semibold">HBX Marketing</strong> — Token Extractor, 2FA Codes &amp; US Names.
          </p>
        </div>

        {/* Included Tools */}
        <div className="mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-well)] p-3 space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00ba7c]/15 border border-[#00ba7c]/30 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-[var(--green-accent)]" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-left">
              <p className="text-xs sm:text-sm font-semibold text-[var(--text-main)]">Token Extractor</p>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                Extract auth_token from cookies instantly
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00ba7c]/15 border border-[#00ba7c]/30 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-[var(--green-accent)]" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-left">
              <p className="text-xs sm:text-sm font-semibold text-[var(--text-main)]">2FA Code Generator</p>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                Live 6-digit TOTP codes with 30s timer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00ba7c]/15 border border-[#00ba7c]/30 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4 text-[var(--green-accent)]" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-left">
              <p className="text-xs sm:text-sm font-semibold text-[var(--text-main)]">US Names</p>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                Random US full names &amp; @usernames
              </p>
            </div>
          </div>
        </div>

        {/* Telegram Channel Join Notice */}
        <div className="mt-3.5 rounded-xl border border-[#229ED9]/35 bg-[#229ED9]/10 px-3.5 py-2.5 flex items-center gap-2.5 text-left">
          {channelClicked || hasUnlocked ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--green-accent)] shrink-0" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4 text-[var(--tg-icon)] shrink-0" aria-hidden="true" />
          )}
          <p className="text-xs text-[var(--tg-text)] leading-snug">
            {hasUnlocked
              ? 'Thanks for joining HBX Marketing on Telegram!'
              : channelClicked
                ? 'Joined HBX Marketing? Now click below to enter HBX Tools.'
                : 'First join HBX Marketing (@hbx_marketiing), then enter HBX Tools.'}
          </p>
        </div>

        {/* Action Button(s) */}
        {!canDismiss ? (
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleJoinClick}
            className="mt-3.5 w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#15803d] hover:bg-[#166534] text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] no-underline"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Enter HBX Tools</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
          </a>
        ) : (
          <div className="mt-3.5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleEnterTools}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#15803d] hover:bg-[#166534] text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e]"
            >
              <span>Enter HBX Tools</span>
            </button>
          </div>
        )}

        {/* Free Tools Telegram Backup Channel Link */}
        <a
          href={FREE_TOOLS_BACKUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border border-[#fde047]/80 bg-gradient-to-r from-[#facc15] via-[#fbbf24] to-[#f59e0b] hover:from-[#fde047] hover:to-[#fbbf24] text-[#09090b] shadow-[0_0_22px_rgba(250,204,21,0.35)] inline-flex items-center justify-center gap-2 transition-all duration-150 hover:scale-[1.01] no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fde047]"
        >
          <Gift className="w-4 h-4 text-[#09090b] shrink-0" aria-hidden="true" />
          <span>Join here to get more free tools (@hbx_backup)</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#09090b] shrink-0" aria-hidden="true" />
        </a>

        {/* Security Note */}
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[var(--sec-text)]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00ba7c] shrink-0" aria-hidden="true" />
          <span>100% Private — Runs locally in your browser.</span>
        </div>
      </div>
    </div>
  );
}
