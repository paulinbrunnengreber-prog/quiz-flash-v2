import React from 'react';
import {
  Award,
  BookOpen,
  Flame,
  Layers,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GradeLevel, ProfileCustomization, SubjectId } from '../types';
import {
  AVATAR_FRAME_PRESETS,
  AVATAR_PRESETS,
  BANNER_PRESETS,
  PROFILE_BG_PRESETS,
  PROFILE_BORDER_PRESETS,
  PROGRESSION_BADGES,
  StudentProgressSnapshot,
} from '../data/cosmetics';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { GRADE_LABELS } from '../utils/storage';
import { isSafeImageDataUrl } from '../utils/imageSecurity';
import { PlanetIcon } from './PlanetIcons';

interface ProfileAvatarProps {
  customization: ProfileCustomization;
  size?: number;
  showEmojiBadge?: boolean;
  className?: string;
}

export const SpaceAvatarSvg: React.FC<{ presetId: string; size?: number }> = ({
  presetId,
  size = 64,
}) => {
  const preset = AVATAR_PRESETS.find((a) => a.id === presetId) ?? AVATAR_PRESETS[0];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full block"
    >
      <rect width="96" height="96" fill={preset.bg} />
      <circle cx="18" cy="18" r="2.2" fill="#FFFFFF" opacity="0.65" />
      <circle cx="78" cy="22" r="2.6" fill="#FFFFFF" opacity="0.7" />
      <circle cx="80" cy="76" r="1.8" fill="#FFFFFF" opacity="0.55" />

      {preset.category === 'astronaute' && (
        <g>
          {/* Helmet & suit */}
          <path
            d="M24 88C24 72 34 65 48 65C62 65 72 72 72 88"
            fill="#FFFDF5"
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <rect
            x="40"
            y="72"
            width="16"
            height="10"
            rx="3"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="2.5"
          />
          <circle
            cx="48"
            cy="42"
            r="23"
            fill="#FFFDF5"
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <rect
            x="30"
            y="29"
            width="36"
            height="24"
            rx="12"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="3"
          />
          <circle cx="40" cy="40" r="3" fill="#FFFDF5" />
          <circle cx="56" cy="40" r="3" fill="#FFFDF5" />
          <path
            d="M42 47C45 50 51 50 54 47"
            stroke="#FBBF24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M35 33L42 33"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      )}

      {preset.category === 'extraterrestre' && (
        <g>
          {/* Antenna */}
          <line x1="48" y1="12" x2="48" y2="25" stroke="#09091A" strokeWidth="3.5" />
          <circle
            cx="48"
            cy="12"
            r="5"
            fill="#FDE047"
            stroke="#09091A"
            strokeWidth="2.8"
          />
          {/* Body & head */}
          <path
            d="M27 88C27 73 35 66 48 66C61 66 69 73 69 88"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <ellipse
            cx="48"
            cy="44"
            rx="23"
            ry="20"
            fill="#A7F3D0"
            stroke="#09091A"
            strokeWidth="3.5"
          />
          {/* Three cosmic eyes */}
          <circle cx="37" cy="43" r="4.5" fill="#09091A" />
          <circle cx="48" cy="36" r="4" fill="#09091A" />
          <circle cx="59" cy="43" r="4.5" fill="#09091A" />
          <circle cx="38.2" cy="41.8" r="1.5" fill="#FFFFFF" />
          <circle cx="49" cy="35" r="1.3" fill="#FFFFFF" />
          <circle cx="60.2" cy="41.8" r="1.5" fill="#FFFFFF" />
          <path
            d="M41 53C45 57 51 57 55 53"
            stroke="#09091A"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}

      {preset.category === 'robot' && (
        <g>
          <line x1="48" y1="14" x2="48" y2="25" stroke="#09091A" strokeWidth="3.5" />
          <circle cx="48" cy="13" r="4.5" fill="#FBBF24" stroke="#09091A" strokeWidth="2.5" />
          <rect
            x="26"
            y="68"
            width="44"
            height="22"
            rx="8"
            fill="#E2E8F0"
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <rect
            x="24"
            y="25"
            width="48"
            height="40"
            rx="11"
            fill="#F8FAFC"
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <rect
            x="31"
            y="34"
            width="34"
            height="16"
            rx="6"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="2.5"
          />
          <circle cx="41" cy="42" r="3.2" fill="#38BDF8" />
          <circle cx="55" cy="42" r="3.2" fill="#38BDF8" />
          <rect x="38" y="55" width="20" height="4" rx="2" fill="#09091A" />
        </g>
      )}

      {preset.category === 'planete' && (
        <g>
          <circle
            cx="48"
            cy="48"
            r="22"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <ellipse
            cx="48"
            cy="48"
            rx="38"
            ry="11"
            transform="rotate(-18 48 48)"
            stroke="#FFFDF5"
            strokeWidth="4.5"
          />
          <ellipse
            cx="48"
            cy="48"
            rx="38"
            ry="11"
            transform="rotate(-18 48 48)"
            stroke="#09091A"
            strokeWidth="2"
          />
          <circle cx="41" cy="44" r="2.8" fill="#09091A" />
          <circle cx="55" cy="44" r="2.8" fill="#09091A" />
          <path
            d="M44 51C46.5 53.5 49.5 53.5 52 51"
            stroke="#09091A"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      )}

      {preset.category === 'fusee' && (
        <g>
          {/* Flames */}
          <path
            d="M41 68L48 84L55 68Z"
            fill="#FDE047"
            stroke="#09091A"
            strokeWidth="2.5"
          />
          {/* Fins */}
          <path
            d="M32 52L20 67L35 65Z"
            fill="#FBBF24"
            stroke="#09091A"
            strokeWidth="3"
          />
          <path
            d="M64 52L76 67L61 65Z"
            fill="#FBBF24"
            stroke="#09091A"
            strokeWidth="3"
          />
          {/* Rocket body */}
          <path
            d="M48 16C59 26 64 42 62 66H34C32 42 37 26 48 16Z"
            fill={preset.accent}
            stroke="#09091A"
            strokeWidth="3.5"
          />
          <circle
            cx="48"
            cy="43"
            r="9"
            fill="#38BDF8"
            stroke="#09091A"
            strokeWidth="3"
          />
          <circle cx="45" cy="40" r="2.2" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
};

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  customization,
  size = 88,
  showEmojiBadge = true,
  className = '',
}) => {
  const frame =
    AVATAR_FRAME_PRESETS.find((f) => f.id === customization.avatarFrameId) ??
    AVATAR_FRAME_PRESETS[0];

  const hasSafePhoto =
    customization.avatarMode === 'photo' &&
    isSafeImageDataUrl(customization.avatarPhotoDataUrl);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {customization.visualEffectsEnabled && (
        <div
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-full bg-amber-400/25 blur-sm pointer-events-none animate-pulse"
        />
      )}

      <div
        className={`relative w-full h-full rounded-full overflow-hidden bg-[#FFF8E7] dark:bg-[#191D4D] ${frame.ringClass}`}
      >
        {hasSafePhoto ? (
          <img
            src={customization.avatarPhotoDataUrl}
            alt="Photo de profil"
            className="w-full h-full object-cover"
          />
        ) : (
          <SpaceAvatarSvg presetId={customization.avatarPresetId} size={size} />
        )}
      </div>

      {showEmojiBadge && customization.favoriteEmoji && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FFFDF5] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 flex items-center justify-center text-sm shadow-sm"
        >
          {customization.favoriteEmoji}
        </span>
      )}
    </div>
  );
};

export interface ProfileCardDisplayData {
  displayName: string;
  grade?: GradeLevel;
  customization: ProfileCustomization;
  progress: StudentProgressSnapshot;
  avgScore?: number;
  streakDays?: number;
  isFriendPreview?: boolean;
  privacyNotice?: string;
}

export const ProfileCardView: React.FC<{
  data: ProfileCardDisplayData;
  actionSlot?: React.ReactNode;
}> = ({ data, actionSlot }) => {
  const { customization, progress } = data;
  const borderPreset =
    PROFILE_BORDER_PRESETS.find((b) => b.id === customization.profileBorderId) ??
    PROFILE_BORDER_PRESETS[0];
  const bgPreset =
    PROFILE_BG_PRESETS.find((b) => b.id === customization.profileBgId) ??
    PROFILE_BG_PRESETS[0];
  const bannerPreset =
    BANNER_PRESETS.find((b) => b.id === customization.bannerPresetId) ??
    BANNER_PRESETS[0];

  const hasSafeBannerPhoto =
    customization.bannerMode === 'photo' &&
    isSafeImageDataUrl(customization.bannerPhotoDataUrl);

  const unlockedBadgeObjects = PROGRESSION_BADGES.filter((b) => {
    const unlocked =
      b.unlock.type === 'quizzes'
        ? progress.quizzes >= b.unlock.count
        : b.unlock.type === 'flashcards'
          ? progress.flashcards >= b.unlock.count
          : b.unlock.type === 'planets'
            ? progress.unlockedPlanets.length >= b.unlock.count
            : progress.xp >= b.unlock.count;
    return unlocked;
  });

  const displayBadges = data.isFriendPreview
    ? PROGRESSION_BADGES.filter((b) =>
        customization.equippedBadgeIds.includes(b.id)
      )
    : customization.equippedBadgeIds.length > 0
      ? unlockedBadgeObjects.filter((b) =>
          customization.equippedBadgeIds.includes(b.id)
        )
      : unlockedBadgeObjects.slice(0, 4);

  return (
    <div
      className={`rounded-3xl overflow-hidden ${bgPreset.bgClass} ${borderPreset.cardBorderClass} shadow-[0_6px_0_#09091a]`}
    >
      {/* Banner */}
      <div
        className="relative h-32 sm:h-40 w-full overflow-hidden border-b-2 border-slate-950/80 dark:border-amber-400/40"
        style={
          hasSafeBannerPhoto
            ? undefined
            : { background: bannerPreset.style }
        }
      >
        {hasSafeBannerPhoto && (
          <img
            src={customization.bannerPhotoDataUrl}
            alt="Bannière du profil"
            className="w-full h-full object-cover"
          />
        )}

        {/* Decorative subtle stars when visual effects are active */}
        {customization.visualEffectsEnabled && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-80"
            style={{
              backgroundImage:
                'radial-gradient(2px 2px at 15% 28%, #FFFFFF, transparent), radial-gradient(1.5px 1.5px at 42% 65%, #FDE047, transparent), radial-gradient(2px 2px at 78% 24%, #FFFFFF, transparent), radial-gradient(1.5px 1.5px at 88% 72%, #FDE047, transparent)',
            }}
          />
        )}

        {/* Galactic Level pill */}
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/80 text-amber-300 border border-amber-400/60 text-xs font-extrabold backdrop-blur-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Niveau galactique {progress.galacticLevel}</span>
        </div>

        {actionSlot && (
          <div className="absolute top-3 right-3">{actionSlot}</div>
        )}
      </div>

      {/* Main Profile Header */}
      <div className="px-5 sm:px-7 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-11 sm:-mt-12 relative z-10">
          <div className="flex items-end gap-4 min-w-0">
            <ProfileAvatar customization={customization} size={92} />

            <div className="pb-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white truncate">
                  {data.displayName}
                </h2>
                {data.grade && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 text-xs font-extrabold font-mono-num">
                    {GRADE_LABELS[data.grade]}
                  </span>
                )}
              </div>

              {customization.customTitle && (
                <p className="text-xs sm:text-sm font-extrabold text-indigo-700 dark:text-amber-300 mt-0.5">
                  {customization.customTitle}
                </p>
              )}
            </div>
          </div>

          {!data.isFriendPreview && (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 font-mono-num font-extrabold text-xs sm:text-sm shadow-[0_2px_0_#09091a]">
                <Trophy className="w-4 h-4" />
                {progress.xp} XP
              </span>
            </div>
          )}
        </div>

        {/* Bio */}
        {customization.bio && (
          <p className="mt-4 text-sm text-slate-800 dark:text-slate-200 bg-white/65 dark:bg-[#0D0F2B]/70 border border-slate-950/15 dark:border-[#2E347A] rounded-2xl px-4 py-3 leading-relaxed">
            {customization.bio}
          </p>
        )}

        {data.privacyNotice && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl px-4 py-3 bg-white/65 dark:bg-[#0D0F2B]/75 border border-slate-950/15 dark:border-[#2E347A] text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Lock className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{data.privacyNotice}</span>
          </div>
        )}

        {/* Stats Strip (hidden in friend preview if user set stats private) */}
        {(!data.isFriendPreview || customization.privacy.showStats) && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
            <div className="rounded-2xl p-3 bg-white/80 dark:bg-[#0E102C]/85 border border-slate-950/15 dark:border-[#2C3174]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                XP Galactiques
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono-num text-amber-600 dark:text-amber-300 flex items-center gap-1 mt-0.5">
                <Trophy className="w-4 h-4" />
                {progress.xp}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-white/80 dark:bg-[#0E102C]/85 border border-slate-950/15 dark:border-[#2C3174]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Quiz réalisés
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono-num text-indigo-600 dark:text-indigo-300 flex items-center gap-1 mt-0.5">
                <Award className="w-4 h-4" />
                {progress.quizzes}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-white/80 dark:bg-[#0E102C]/85 border border-slate-950/15 dark:border-[#2C3174]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Flashcards maîtrisées
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                <Layers className="w-4 h-4" />
                {progress.flashcards}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-white/80 dark:bg-[#0E102C]/85 border border-slate-950/15 dark:border-[#2C3174]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {data.avgScore !== undefined ? 'Moyenne quiz' : 'Planètes'}
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono-num text-orange-600 dark:text-orange-300 flex items-center gap-1 mt-0.5">
                <Flame className="w-4 h-4" />
                {data.avgScore !== undefined
                  ? `${data.avgScore}%`
                  : `${progress.unlockedPlanets.length}/6`}
              </p>
            </div>
          </div>
        )}

        {/* Badges & Unlocked Planets & Favorite Subjects */}
        <div className="mt-4 space-y-3">
          {(!data.isFriendPreview || customization.privacy.showBadges) &&
            displayBadges.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Badges obtenus ({displayBadges.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {displayBadges.map((b) => (
                    <span
                      key={b.id}
                      title={b.description}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-950 text-xs font-extrabold ${b.accentClass}`}
                    >
                      <span>{b.emoji}</span>
                      <span>{b.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

          {(!data.isFriendPreview || customization.privacy.showFavoriteSubjects) &&
            customization.favoriteSubjects.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Matières préférées</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {customization.favoriteSubjects.map((sid: SubjectId) => {
                    const subj = getSubjectById(sid);
                    return (
                      <span
                        key={sid}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/80 dark:bg-[#0E102C] border border-slate-950/20 dark:border-[#343982] text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <PlanetIcon subjectId={sid} size={16} />
                        <span>{subj.name}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

          {(!data.isFriendPreview || customization.privacy.showUnlockedPlanets) && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Planètes débloquées ({progress.unlockedPlanets.length}/{PLANET_SUBJECTS.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {PLANET_SUBJECTS.map((planet) => {
                  const unlocked = progress.unlockedPlanets.includes(planet.id);
                  return (
                    <span
                      key={planet.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${
                        unlocked
                          ? 'bg-amber-400/25 dark:bg-amber-400/15 border-slate-950/30 dark:border-amber-400/50 text-slate-950 dark:text-amber-200'
                          : 'bg-slate-200/50 dark:bg-[#0B0D27] border-slate-300 dark:border-[#24285C] text-slate-500 opacity-60'
                      }`}
                    >
                      <PlanetIcon subjectId={planet.id} size={16} />
                      <span>{planet.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
