import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BANNER_ROTATOR_POINTER_KEY,
  computeBannerSlotTheme,
  isBannerSlotSuppressed,
  isInternalAppRoutePath,
  markBannerSlotDismissed,
  normalizeBannerDestinationUrl,
} from '../lib/bannerRotator';
import { isEnglishLang } from '../lib/i18n';
import { buildPageHref, isPlainSpaClick } from '../lib/seo';
import type {
  BannerRotatorButtonAction,
  BannerRotatorConfig,
  BannerRotatorSlot,
  SiteLanguage,
  ThemePaletteId,
} from '../types/note';

const COOKIE_CONSENT_KEY = 'mindlog_cookie_consent_v1';

interface BannerCardLayoutProps {
  slot: BannerRotatorSlot;
  paletteId: ThemePaletteId;
  isDark: boolean;
  heroAccentOverride?: string;
  baseUrl?: string;
  language?: SiteLanguage;
  mode?: 'fixed' | 'preview';
  onNavigateInternal?: (path: string) => void;
  onButtonTrigger: (action: BannerRotatorButtonAction, url: string) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function BannerCardLayout({
  slot,
  paletteId,
  isDark,
  heroAccentOverride,
  baseUrl,
  language = 'id-ID',
  mode = 'fixed',
  onNavigateInternal,
  onButtonTrigger,
  onMouseEnter,
  onMouseLeave,
}: BannerCardLayoutProps) {
  const en = isEnglishLang(language);
  const theme = useMemo(
    () => computeBannerSlotTheme(slot, isDark, paletteId, heroAccentOverride),
    [slot, isDark, paletteId, heroAccentOverride]
  );

  const trimmedMessage = (slot.message || '').trim();
  const trimmedLinkLabel = (slot.linkLabel || '').trim();
  const normalizedLinkUrl = normalizeBannerDestinationUrl(slot.linkUrl);
  const linkIsInternal = isInternalAppRoutePath(normalizedLinkUrl);

  const secondaryLabel = (slot.secondaryBtnLabel || '').trim();
  const primaryLabel = (slot.primaryBtnLabel || '').trim();

  const renderLinkHref = (rawUrl: string): string => {
    const clean = normalizeBannerDestinationUrl(rawUrl);
    if (!clean) return '#';
    if (isInternalAppRoutePath(clean) && baseUrl) {
      const cleanBase = baseUrl.replace(/\/+$/, '');
      return `${cleanBase}${clean}`;
    }
    return clean;
  };

  const renderActionButton = (
    label: string,
    action: BannerRotatorButtonAction,
    rawUrl: string,
    variant: 'secondary' | 'primary'
  ) => {
    if (!label) return null;
    const isSecondary = variant === 'secondary';
    const className = isSecondary
      ? 'px-3 py-1.5 text-xs font-medium rounded-lg border transition-opacity hover:opacity-85 whitespace-nowrap'
      : 'px-3 py-1.5 text-xs font-semibold rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap';

    const style = isSecondary
      ? {
          borderColor: theme.secondaryBtnBorder,
          color: theme.secondaryBtnText,
          backgroundColor: theme.secondaryBtnBg,
        }
      : {
          backgroundColor: theme.primaryBtnBg,
          color: theme.primaryBtnText,
        };

    const destUrl = normalizeBannerDestinationUrl(rawUrl);
    if (action === 'open-url' && destUrl) {
      const isInternal = isInternalAppRoutePath(destUrl);
      const href = isInternal ? renderLinkHref(destUrl) : destUrl;
      return (
        <a
          href={href}
          target={isInternal ? undefined : '_blank'}
          rel={isInternal ? undefined : 'noopener noreferrer'}
          onClick={(e) => {
            if (isInternal && onNavigateInternal && isPlainSpaClick(e)) {
              e.preventDefault();
              onNavigateInternal(destUrl);
            }
            onButtonTrigger(action, destUrl);
          }}
          className={className}
          style={style}
        >
          {label}
        </a>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onButtonTrigger(action, destUrl)}
        className={className}
        style={style}
      >
        {label}
      </button>
    );
  };

  const wrapperClass =
    mode === 'fixed'
      ? 'fixed bottom-3 left-3 right-3 z-40 max-w-4xl mx-auto rounded-xl border backdrop-blur-sm shadow-lg px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all duration-200'
      : 'w-full max-w-4xl mx-auto rounded-xl border backdrop-blur-sm shadow-lg px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all duration-200';

  return (
    <aside
      aria-label={
        slot.label
          ? `${en ? 'Announcement banner' : 'Banner pengumuman'}: ${slot.label}`
          : en
          ? 'Announcement banner'
          : 'Banner pengumuman'
      }
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        backgroundColor: theme.bgSurfaceRgba,
        borderColor: theme.borderColor,
        color: theme.textColor,
      }}
      className={wrapperClass}
    >
      <p className="text-xs leading-relaxed" style={{ color: theme.textColor }}>
        {trimmedMessage}
        {trimmedLinkLabel && normalizedLinkUrl && (
          <>
            {' '}
            <a
              href={
                linkIsInternal
                  ? renderLinkHref(normalizedLinkUrl)
                  : normalizedLinkUrl || buildPageHref('home', baseUrl)
              }
              target={!linkIsInternal && slot.linkNewTab ? '_blank' : undefined}
              rel={!linkIsInternal && slot.linkNewTab ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (linkIsInternal && onNavigateInternal && isPlainSpaClick(e)) {
                  e.preventDefault();
                  onNavigateInternal(normalizedLinkUrl);
                }
              }}
              className="font-semibold underline underline-offset-2 hover:opacity-85"
              style={{ color: theme.linkColor }}
            >
              {trimmedLinkLabel}
            </a>
          </>
        )}
      </p>

      {(secondaryLabel || primaryLabel) && (
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {renderActionButton(
            secondaryLabel,
            slot.secondaryBtnAction,
            slot.secondaryBtnUrl,
            'secondary'
          )}
          {renderActionButton(
            primaryLabel,
            slot.primaryBtnAction,
            slot.primaryBtnUrl,
            'primary'
          )}
        </div>
      )}
    </aside>
  );
}

interface BannerRotatorDisplayProps {
  rotator: BannerRotatorConfig;
  paletteId: ThemePaletteId;
  isDark: boolean;
  heroAccentOverride?: string;
  language?: SiteLanguage;
  baseUrl?: string;
  cookieNoticeEnabled: boolean;
  isAdminRoute: boolean;
  onNavigateInternal: (path: string) => void;
}

export function BannerRotatorDisplay({
  rotator,
  paletteId,
  isDark,
  heroAccentOverride,
  language = 'id-ID',
  baseUrl,
  cookieNoticeEnabled,
  isAdminRoute,
  onNavigateInternal,
}: BannerRotatorDisplayProps) {
  const [cookieCleared, setCookieCleared] = useState<boolean>(false);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const nextTimerRef = useRef<number | null>(null);

  const eligibleSlots = useMemo(() => {
    if (!rotator.enabled) return [];
    return rotator.slots.filter(
      (s) =>
        s.enabled &&
        (s.message.trim().length > 0 || s.primaryBtnLabel.trim().length > 0) &&
        !isBannerSlotSuppressed(s)
    );
  }, [rotator]);

  const checkCookieStatus = useCallback(() => {
    if (!cookieNoticeEnabled) {
      setCookieCleared(true);
      return;
    }
    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      setCookieCleared(Boolean(saved));
    } catch {
      setCookieCleared(true);
    }
  }, [cookieNoticeEnabled]);

  useEffect(() => {
    checkCookieStatus();
    const handler = () => checkCookieStatus();
    window.addEventListener('mindlog:cookie-resolved', handler);
    return () => window.removeEventListener('mindlog:cookie-resolved', handler);
  }, [checkCookieStatus]);

  const pickNextSlot = useCallback(
    (excludeSlotId?: number | null): BannerRotatorSlot | null => {
      if (eligibleSlots.length === 0) return null;

      if (rotator.rotationOrder === 'random') {
        const pool =
          eligibleSlots.length > 1 && excludeSlotId
            ? eligibleSlots.filter((s) => s.id !== excludeSlotId)
            : eligibleSlots;
        return pool[Math.floor(Math.random() * pool.length)] || eligibleSlots[0];
      }

      // Sequential rotation across active eligible slots
      if (excludeSlotId) {
        const currentIdx = eligibleSlots.findIndex((s) => s.id === excludeSlotId);
        const nextSlot =
          currentIdx >= 0
            ? eligibleSlots[(currentIdx + 1) % eligibleSlots.length]
            : eligibleSlots[0];
        try {
          window.localStorage.setItem(BANNER_ROTATOR_POINTER_KEY, String(nextSlot.id));
        } catch {
          // ignore
        }
        return nextSlot;
      }

      let lastId = 0;
      try {
        lastId = Number(window.localStorage.getItem(BANNER_ROTATOR_POINTER_KEY) || '0');
      } catch {
        lastId = 0;
      }

      const nextAfterLast = eligibleSlots.find((s) => s.id > lastId) || eligibleSlots[0];
      try {
        window.localStorage.setItem(BANNER_ROTATOR_POINTER_KEY, String(nextAfterLast.id));
      } catch {
        // ignore
      }
      return nextAfterLast;
    },
    [eligibleSlots, rotator.rotationOrder]
  );

  useEffect(() => {
    if (nextTimerRef.current) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }

    if (!rotator.enabled || isAdminRoute || !cookieCleared || eligibleSlots.length === 0) {
      setActiveSlotId(null);
      return;
    }

    setActiveSlotId((prev) => {
      if (prev && eligibleSlots.some((s) => s.id === prev)) {
        return prev;
      }
      const initial = pickNextSlot(null);
      return initial ? initial.id : null;
    });
  }, [rotator.enabled, isAdminRoute, cookieCleared, eligibleSlots, pickNextSlot]);

  const activeSlot = useMemo(
    () => (activeSlotId ? eligibleSlots.find((s) => s.id === activeSlotId) || null : null),
    [activeSlotId, eligibleSlots]
  );

  // Auto-disappear countdown for slots configured as 'auto-disappear'
  useEffect(() => {
    if (!activeSlot || paused || activeSlot.dismissMode !== 'auto-disappear') {
      return;
    }

    const durationMs = Math.max(2, Math.min(120, activeSlot.autoHideSeconds || 10)) * 1000;
    const timer = window.setTimeout(() => {
      markBannerSlotDismissed(activeSlot);
      const expiredId = activeSlot.id;
      setActiveSlotId(null);

      if (rotator.afterDisappear === 'rotate-next') {
        nextTimerRef.current = window.setTimeout(() => {
          const next = pickNextSlot(expiredId);
          if (next) {
            setActiveSlotId(next.id);
          }
        }, 1400);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [activeSlot, paused, rotator.afterDisappear, pickNextSlot]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) {
        window.clearTimeout(nextTimerRef.current);
      }
    };
  }, []);

  if (!activeSlot || isAdminRoute || !rotator.enabled || !cookieCleared) {
    return null;
  }

  const handleButtonTrigger = (action: BannerRotatorButtonAction) => {
    if (nextTimerRef.current) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }

    if (action === 'next-slot') {
      const next = pickNextSlot(activeSlot.id);
      if (next && next.id !== activeSlot.id) {
        setActiveSlotId(next.id);
      } else {
        markBannerSlotDismissed(activeSlot);
        setActiveSlotId(null);
      }
      return;
    }

    // 'dismiss' or 'open-url'
    markBannerSlotDismissed(activeSlot);
    setActiveSlotId(null);
  };

  return (
    <BannerCardLayout
      slot={activeSlot}
      paletteId={paletteId}
      isDark={isDark}
      heroAccentOverride={heroAccentOverride}
      baseUrl={baseUrl}
      language={language}
      mode="fixed"
      onNavigateInternal={onNavigateInternal}
      onButtonTrigger={(action) => handleButtonTrigger(action)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    />
  );
}
