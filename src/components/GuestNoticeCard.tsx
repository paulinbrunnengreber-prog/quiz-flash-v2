import React from 'react';
import { Lock, LogIn } from 'lucide-react';

export type ProtectedAccountAction =
  | 'customize_profile'
  | 'create_flashcard_group'
  | 'edit_flashcards'
  | 'galaxy_shop_or_custom'
  | 'friends_social'
  | 'import_course'
  | 'edit_planning'
  | 'cloud_save';

export function isGuestActionAllowed(
  action: ProtectedAccountAction | 'demo_quiz' | 'demo_flashcards' | 'galaxy_preview' | 'info_pages',
  isGuest: boolean
): boolean {
  if (!isGuest) return true;
  return (
    action === 'demo_quiz' ||
    action === 'demo_flashcards' ||
    action === 'galaxy_preview' ||
    action === 'info_pages'
  );
}

interface GuestNoticeCardProps {
  title: string;
  description: string;
  onConnect?: () => void;
  compact?: boolean;
}

export const GuestNoticeCard: React.FC<GuestNoticeCardProps> = ({
  title,
  description,
  onConnect,
  compact = false,
}) => (
  <div
    data-testid="guest-notice-card"
    className={`rounded-2xl ${
      compact ? 'p-3.5' : 'p-4 sm:p-5'
    } bg-[#EFE2BC]/75 dark:bg-[#161A4A] border-2 border-slate-950/20 dark:border-amber-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
  >
    <div className="flex items-start gap-2.5 min-w-0">
      <span className="w-8 h-8 rounded-xl bg-amber-400/25 border border-amber-500/40 flex items-center justify-center shrink-0 mt-0.5">
        <Lock className="w-4 h-4 text-amber-700 dark:text-amber-300" />
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white">
          {title}
        </p>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
          {description}
        </p>
      </div>
    </div>

    {onConnect && (
      <button
        type="button"
        onClick={onConnect}
        className="pop-btn shrink-0 min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border-2 border-slate-950 shadow-[0_3px_0_#09091a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Se connecter</span>
      </button>
    )}
  </div>
);
