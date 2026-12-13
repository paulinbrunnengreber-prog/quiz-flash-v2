import React, { useState } from 'react';
import {
  Award,
  Check,
  Eye,
  Image as ImageIcon,
  Lock,
  Palette,
  Save,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  AppState,
  GradeLevel,
  ProfileCustomization,
  ProfilePrivacySettings,
  SubjectId,
} from '../types';
import {
  AVATAR_FRAME_PRESETS,
  AVATAR_PRESETS,
  BANNER_PRESETS,
  FAVORITE_EMOJIS,
  getStudentProgress,
  isRequirementUnlocked,
  normalizeCustomization,
  PROFILE_BG_PRESETS,
  PROFILE_BORDER_PRESETS,
  PROGRESSION_BADGES,
  SPATIAL_TITLES,
} from '../data/cosmetics';
import { PLANET_SUBJECTS } from '../data/curriculum';
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import {
  loadSecureImageFromFile,
  renderCroppedImage,
} from '../utils/imageSecurity';
import { GalaxySelect } from './GalaxySelect';
import { PlanetIcon } from './PlanetIcons';
import { ProfileCardView, SpaceAvatarSvg } from './AvatarCanvas';

type CustomizerTab = 'avatar' | 'banner' | 'infos' | 'privacy';

interface ProfileCustomizerModalProps {
  state: AppState;
  onSave: (payload: {
    name: string;
    grade: GradeLevel;
    customization: ProfileCustomization;
  }) => void;
  onClose: () => void;
}

export const ProfileCustomizerModal: React.FC<ProfileCustomizerModalProps> = ({
  state,
  onSave,
  onClose,
}) => {
  const progress = getStudentProgress(state);

  const [tab, setTab] = useState<CustomizerTab>('avatar');
  const [draftName, setDraftName] = useState(state.profile.name);
  const [draftGrade, setDraftGrade] = useState<GradeLevel>(state.profile.grade);
  const [draft, setDraft] = useState<ProfileCustomization>(() =>
    normalizeCustomization(state.profile.customization)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Interactive cropper state for Avatar or Banner
  const [cropTarget, setCropTarget] = useState<'avatar' | 'banner' | null>(null);
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1.1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);

  const avgScore =
    state.missionHistory.length > 0
      ? Math.round(
          state.missionHistory.reduce((acc, m) => acc + m.scorePercent, 0) /
            state.missionHistory.length
        )
      : 0;

  const handleUploadImage = async (
    target: 'avatar' | 'banner',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const loaded = await loadSecureImageFromFile(file);
      setCropTarget(target);
      setCropSourceUrl(loaded.dataUrl);
      setCropZoom(1.1);
      setCropOffsetX(0);
      setCropOffsetY(0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Impossible d’importer cette image.'
      );
    }
  };

  const applyCrop = async () => {
    if (!cropTarget || !cropSourceUrl) return;
    setErrorMsg(null);
    try {
      if (cropTarget === 'avatar') {
        const cropped = await renderCroppedImage({
          sourceDataUrl: cropSourceUrl,
          outWidth: 160,
          outHeight: 160,
          zoom: cropZoom,
          offsetX: cropOffsetX,
          offsetY: cropOffsetY,
          maxChars: 18000,
        });
        setDraft((prev) => ({
          ...prev,
          avatarMode: 'photo',
          avatarPhotoDataUrl: cropped,
        }));
      } else {
        const cropped = await renderCroppedImage({
          sourceDataUrl: cropSourceUrl,
          outWidth: 720,
          outHeight: 240,
          zoom: cropZoom,
          offsetX: cropOffsetX,
          offsetY: cropOffsetY,
          maxChars: 36000,
        });
        setDraft((prev) => ({
          ...prev,
          bannerMode: 'photo',
          bannerPhotoDataUrl: cropped,
        }));
      }
      setCropTarget(null);
      setCropSourceUrl(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur lors du recadrage.'
      );
    }
  };

  const toggleFavoriteSubject = (sid: SubjectId) => {
    setDraft((prev) => {
      const exists = prev.favoriteSubjects.includes(sid);
      return {
        ...prev,
        favoriteSubjects: exists
          ? prev.favoriteSubjects.filter((s) => s !== sid)
          : [...prev.favoriteSubjects, sid].slice(0, 4),
      };
    });
  };

  const toggleEquippedBadge = (badgeId: string) => {
    setDraft((prev) => {
      const exists = prev.equippedBadgeIds.includes(badgeId);
      if (exists) {
        return {
          ...prev,
          equippedBadgeIds: prev.equippedBadgeIds.filter((id) => id !== badgeId),
        };
      }
      return {
        ...prev,
        equippedBadgeIds: [...prev.equippedBadgeIds, badgeId].slice(0, 4),
      };
    });
  };

  const togglePrivacyKey = (key: keyof ProfilePrivacySettings) => {
    setDraft((prev) => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [key]: !prev.privacy[key],
      },
    }));
  };

  const handleConfirmSave = () => {
    const cleanName = draftName.trim().slice(0, 32) || state.profile.name;
    onSave({
      name: cleanName,
      grade: draftGrade,
      customization: {
        ...draft,
        bio: draft.bio.trim().slice(0, 160),
        customTitle: draft.customTitle.trim().slice(0, 40),
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl bg-[#FFFDF5] dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-amber-400 shadow-2xl overflow-hidden">
        {/* Top Modal Bar */}
        <div className="px-5 py-4 border-b-2 border-slate-950/15 dark:border-[#292E6B] bg-[#EFE2BC]/60 dark:bg-[#13153A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white">
              Personnaliser mon profil
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-xl bg-white dark:bg-[#191D4D] border border-slate-950/20 dark:border-[#3A4096] text-slate-700 dark:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: Live Preview + Editor Controls */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LIVE PREVIEW */}
            <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  Aperçu en direct
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  100 % gratuit
                </span>
              </div>

              <ProfileCardView
                data={{
                  displayName: draftName.trim() || 'Explorateur',
                  grade: draftGrade,
                  customization: draft,
                  progress,
                  avgScore,
                  streakDays: state.profile.streakDays,
                }}
              />
            </div>

            {/* EDITOR PANEL */}
            <div className="lg:col-span-7 space-y-5">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-100 dark:bg-rose-950/50 border-2 border-rose-400 text-xs font-bold text-rose-800 dark:text-rose-200">
                  {errorMsg}
                </div>
              )}

              {/* Interactive Cropper Box when uploading photo or banner */}
              {cropTarget && cropSourceUrl && (
                <div className="rounded-2xl p-4 bg-[#EFE2BC] dark:bg-[#171A4A] border-2 border-slate-950 dark:border-amber-400 space-y-4 shadow-[0_4px_0_#09091a]">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                      <ZoomIn className="w-4 h-4 text-amber-600 dark:text-amber-300" />
                      <span>
                        Recadrer {cropTarget === 'avatar' ? 'ta photo' : 'ta bannière'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCropTarget(null);
                        setCropSourceUrl(null);
                      }}
                      className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>

                  {/* Interactive visual crop frame */}
                  <div className="flex justify-center">
                    <div
                      className={`relative overflow-hidden border-2 border-slate-950 bg-slate-900 ${
                        cropTarget === 'avatar'
                          ? 'w-40 h-40 rounded-full'
                          : 'w-full h-36 rounded-2xl'
                      }`}
                    >
                      <img
                        src={cropSourceUrl}
                        alt="Aperçu du recadrage"
                        className="w-full h-full object-cover select-none pointer-events-none"
                        style={{
                          transform: `translate(${cropOffsetX * 0.45}%, ${cropOffsetY * 0.45}%) scale(${cropZoom})`,
                          transformOrigin: 'center center',
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold text-slate-900 dark:text-white">
                    <label className="space-y-1">
                      <span>Zoom ({cropZoom.toFixed(1)}x)</span>
                      <input
                        type="range"
                        min={1}
                        max={2.5}
                        step={0.05}
                        value={cropZoom}
                        onChange={(e) => setCropZoom(Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>Horizontal</span>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={cropOffsetX}
                        onChange={(e) => setCropOffsetX(Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>Vertical</span>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={cropOffsetY}
                        onChange={(e) => setCropOffsetY(Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={applyCrop}
                    className="pop-btn w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
                  >
                    Appliquer ce recadrage
                  </button>
                </div>
              )}

              {/* Editor Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'avatar', label: 'Photo & Cadre', icon: <User className="w-4 h-4" /> },
                    { id: 'banner', label: 'Bannière & Fond', icon: <ImageIcon className="w-4 h-4" /> },
                    { id: 'infos', label: 'Infos & Badges', icon: <Award className="w-4 h-4" /> },
                    { id: 'privacy', label: 'Confidentialité', icon: <Lock className="w-4 h-4" /> },
                  ] as const
                ).map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-[0_2px_0_#09091a]'
                          : 'bg-white dark:bg-[#151845] text-slate-700 dark:text-slate-200 border-slate-950/20 dark:border-[#343982]'
                      }`}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: PHOTO & AVATARS & CADRES */}
              {tab === 'avatar' && (
                <div className="space-y-5">
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                      Photo personnelle (JPG, PNG, WebP)
                    </h3>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Importer et recadrer une photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleUploadImage('avatar', e)}
                          className="hidden"
                        />
                      </label>

                      {draft.avatarPhotoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              avatarMode: 'preset',
                              avatarPhotoDataUrl: undefined,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-300 dark:border-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer ma photo</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Space Avatars */}
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                      Avatars spatiaux (astronautes, aliens, robots, planètes, fusées)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {AVATAR_PRESETS.map((av) => {
                        const unlocked = isRequirementUnlocked(av.unlock, progress);
                        const selected =
                          draft.avatarMode === 'preset' && draft.avatarPresetId === av.id;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                avatarMode: 'preset',
                                avatarPresetId: av.id,
                              }))
                            }
                            className={`p-2.5 rounded-2xl border-2 flex flex-col items-center gap-1.5 text-center transition-all ${
                              selected
                                ? 'bg-amber-400/25 border-slate-950 dark:border-amber-400 shadow-[0_3px_0_#09091a]'
                                : unlocked
                                  ? 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2B3176] hover:border-amber-400 cursor-pointer'
                                  : 'bg-slate-100 dark:bg-[#0B0D24] border-slate-200 dark:border-[#21255A] opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-slate-950">
                              <SpaceAvatarSvg presetId={av.id} size={48} />
                            </div>
                            <span className="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
                              {av.name}
                            </span>
                            {!unlocked && (
                              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300">
                                🔒 {av.unlock.label}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Avatar Frames */}
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                      Cadres de photo de profil
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {AVATAR_FRAME_PRESETS.map((fr) => {
                        const unlocked = isRequirementUnlocked(fr.unlock, progress);
                        const selected = draft.avatarFrameId === fr.id;
                        return (
                          <button
                            key={fr.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              setDraft((prev) => ({ ...prev, avatarFrameId: fr.id }))
                            }
                            className={`p-3 rounded-2xl border-2 text-left space-y-1 transition-colors ${
                              selected
                                ? 'bg-amber-400 text-slate-950 border-slate-950'
                                : unlocked
                                  ? 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2B3176] text-slate-900 dark:text-white cursor-pointer'
                                  : 'opacity-55 border-slate-200 dark:border-[#21255A] cursor-not-allowed'
                            }`}
                          >
                            <p className="text-xs font-extrabold">{fr.name}</p>
                            <p className="text-[10px] font-semibold opacity-80">
                              {unlocked ? 'Débloqué' : `🔒 ${fr.unlock.label}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: BANNER, BORDER, GALACTIC BACKGROUND & VISUAL EFFECTS */}
              {tab === 'banner' && (
                <div className="space-y-5">
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                      Bannière personnelle ou spatiale
                    </h3>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Importer une bannière</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleUploadImage('banner', e)}
                          className="hidden"
                        />
                      </label>

                      {draft.bannerPhotoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              bannerMode: 'preset',
                              bannerPhotoDataUrl: undefined,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-300 dark:border-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer la bannière importée</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {BANNER_PRESETS.map((b) => {
                        const unlocked = isRequirementUnlocked(b.unlock, progress);
                        const selected =
                          draft.bannerMode === 'preset' && draft.bannerPresetId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                bannerMode: 'preset',
                                bannerPresetId: b.id,
                              }))
                            }
                            className={`rounded-2xl overflow-hidden border-2 text-left transition-all ${
                              selected
                                ? 'border-slate-950 dark:border-amber-400 ring-2 ring-amber-400'
                                : unlocked
                                  ? 'border-slate-300 dark:border-[#2B3176] cursor-pointer'
                                  : 'border-slate-200 dark:border-[#21255A] opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <div className="h-12 w-full" style={{ background: b.style }} />
                            <div className="px-3 py-2 bg-slate-50 dark:bg-[#0D0F2B] flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                {b.name}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-amber-300">
                                {unlocked ? (selected ? '✓ Active' : b.kind === 'space' ? 'Espace' : 'Dégradé') : `🔒 ${b.unlock.label}`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card Borders & Galactic Backgrounds */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-2.5">
                      <h3 className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-amber-500" />
                        <span>Bordure de carte</span>
                      </h3>
                      <div className="space-y-2">
                        {PROFILE_BORDER_PRESETS.map((br) => {
                          const unlocked = isRequirementUnlocked(br.unlock, progress);
                          const selected = draft.profileBorderId === br.id;
                          return (
                            <button
                              key={br.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() =>
                                setDraft((prev) => ({ ...prev, profileBorderId: br.id }))
                              }
                              className={`w-full px-3 py-2 rounded-xl border-2 text-left flex items-center justify-between text-xs font-extrabold ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                                  : unlocked
                                    ? 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2B3176] text-slate-900 dark:text-white cursor-pointer'
                                    : 'opacity-55 cursor-not-allowed'
                              }`}
                            >
                              <span>{br.name}</span>
                              {!unlocked && <span className="text-[10px]">🔒 {br.unlock.label}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-2.5">
                      <h3 className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>Arrière-plan du profil</span>
                      </h3>
                      <div className="space-y-2">
                        {PROFILE_BG_PRESETS.map((bg) => {
                          const unlocked = isRequirementUnlocked(bg.unlock, progress);
                          const selected = draft.profileBgId === bg.id;
                          return (
                            <button
                              key={bg.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() =>
                                setDraft((prev) => ({ ...prev, profileBgId: bg.id }))
                              }
                              className={`w-full px-3 py-2 rounded-xl border-2 text-left flex items-center justify-between text-xs font-extrabold ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                                  : unlocked
                                    ? 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2B3176] text-slate-900 dark:text-white cursor-pointer'
                                    : 'opacity-55 cursor-not-allowed'
                              }`}
                            >
                              <span>{bg.name}</span>
                              {!unlocked && <span className="text-[10px]">🔒 {bg.unlock.label}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Visual Effects Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        visualEffectsEnabled: !prev.visualEffectsEnabled,
                      }))
                    }
                    className="w-full p-4 rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950/20 dark:border-[#2E347A] flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                        Effets visuels légers (étoiles & halo)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Désactivable à tout moment pour plus de sobriété.
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border border-slate-950 ${
                        draft.visualEffectsEnabled
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-200 dark:bg-[#1B1F54] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {draft.visualEffectsEnabled ? 'Activés' : 'Désactivés'}
                    </span>
                  </button>
                </div>
              )}

              {/* TAB 3: PERSONAL INFO, EMOJI, TITLE, FAVORITE SUBJECTS & BADGES */}
              {tab === 'infos' && (
                <div className="space-y-4">
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                          Pseudo
                        </label>
                        <input
                          type="text"
                          maxLength={32}
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          placeholder="Ton pseudo"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] text-sm font-bold text-slate-950 dark:text-white"
                        />
                      </div>

                      <GalaxySelect
                        label="Niveau scolaire"
                        value={draftGrade}
                        onChange={(val) => setDraftGrade(val as GradeLevel)}
                        searchable={false}
                        options={ALL_GRADES.map((g) => ({
                          value: g,
                          label: GRADE_LABELS[g],
                        }))}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                        Courte biographie (facultative)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={160}
                        value={draft.bio}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, bio: e.target.value }))
                        }
                        placeholder="Ex : Objectif brevet, passionné d’espace et de maths !"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] text-sm text-slate-950 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                        Titre personnalisé ou titre spatial débloqué
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={draft.customTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, customTitle: e.target.value }))
                        }
                        placeholder="Ex : Explorateur Galactique"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] text-sm font-semibold text-slate-950 dark:text-white mb-2"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {SPATIAL_TITLES.map((t) => {
                          const unlocked = isRequirementUnlocked(t.unlock, progress);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  customTitle: t.label,
                                }))
                              }
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                                draft.customTitle === t.label
                                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                                  : unlocked
                                    ? 'bg-slate-100 dark:bg-[#191D4D] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-[#343982] cursor-pointer'
                                    : 'opacity-50 cursor-not-allowed'
                              }`}
                            >
                              {unlocked ? t.label : `🔒 ${t.label} (${t.unlock.label})`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Favorite Emoji */}
                    <div>
                      <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-2">
                        Emoji préféré
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {FAVORITE_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({ ...prev, favoriteEmoji: em }))
                            }
                            className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border-2 cursor-pointer transition-transform ${
                              draft.favoriteEmoji === em
                                ? 'bg-amber-400 border-slate-950 scale-105'
                                : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-300 dark:border-[#343982]'
                            }`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Favorite Subjects */}
                    <div>
                      <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-2">
                        Matières préférées (jusqu’à 4)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {PLANET_SUBJECTS.map((subj) => {
                          const active = draft.favoriteSubjects.includes(subj.id);
                          return (
                            <button
                              key={subj.id}
                              type="button"
                              onClick={() => toggleFavoriteSubject(subj.id)}
                              className={`p-2.5 rounded-xl border-2 flex items-center gap-2 text-xs font-bold text-left cursor-pointer ${
                                active
                                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                                  : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-[#2E347A]'
                              }`}
                            >
                              <PlanetIcon subjectId={subj.id} size={20} />
                              <span className="truncate">{subj.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Badges to showcase */}
                    <div>
                      <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-2">
                        Badges scolaires à afficher (jusqu’à 4)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PROGRESSION_BADGES.map((badge) => {
                          const unlocked = isRequirementUnlocked(badge.unlock, progress);
                          const equipped = draft.equippedBadgeIds.includes(badge.id);
                          return (
                            <button
                              key={badge.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => toggleEquippedBadge(badge.id)}
                              className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 text-left ${
                                equipped
                                  ? 'bg-amber-400/25 border-slate-950 dark:border-amber-400'
                                  : unlocked
                                    ? 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2E347A] cursor-pointer'
                                    : 'opacity-50 border-slate-200 dark:border-[#21255A] cursor-not-allowed'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-lg">{badge.emoji}</span>
                                <div className="min-w-0">
                                  <p className="text-xs font-extrabold text-slate-950 dark:text-white truncate">
                                    {badge.name}
                                  </p>
                                  <p className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                                    {unlocked ? badge.description : `🔒 ${badge.unlock.label}`}
                                  </p>
                                </div>
                              </div>
                              {equipped && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: PRIVACY SETTINGS (PRIVATE BY DEFAULT) */}
              {tab === 'privacy' && (
                <div className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2E347A] space-y-4">
                  <div className="p-3.5 rounded-2xl bg-[#EFE2BC]/70 dark:bg-[#191D4D] border border-slate-950/20 dark:border-amber-400/40 flex items-start gap-2.5">
                    <Lock className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-900 dark:text-slate-100 space-y-1">
                      <p className="font-extrabold">
                        Ton profil est privé par défaut.
                      </p>
                      <p>
                        Seuls tes amis acceptés peuvent voir les éléments que tu actives ci-dessous. Ton e-mail et tes données sensibles ne sont jamais partagés.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          key: 'showTitleAndEmoji',
                          label: 'Titre personnalisé & emoji préféré',
                        },
                        {
                          key: 'showBio',
                          label: 'Biographie',
                        },
                        {
                          key: 'showGrade',
                          label: 'Niveau scolaire (classe)',
                        },
                        {
                          key: 'showFavoriteSubjects',
                          label: 'Matières préférées',
                        },
                        {
                          key: 'showStats',
                          label: 'XP, quiz réalisés & flashcards maîtrisées',
                        },
                        {
                          key: 'showBadges',
                          label: 'Badges scolaires obtenus',
                        },
                        {
                          key: 'showUnlockedPlanets',
                          label: 'Planètes débloquées',
                        },
                      ] as const
                    ).map((item) => {
                      const enabled = draft.privacy[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => togglePrivacyKey(item.key)}
                          className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2E347A] flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.label}
                          </span>
                          <span
                            className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
                              enabled
                                ? 'bg-emerald-400 text-slate-950 border-slate-950'
                                : 'bg-slate-200 dark:bg-[#191D4D] text-slate-600 dark:text-slate-300 border-transparent'
                            }`}
                          >
                            {enabled ? 'Visible aux amis' : 'Privé'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer: Annuler & Enregistrer les modifications */}
        <div className="px-5 py-4 border-t-2 border-slate-950/15 dark:border-[#292E6B] bg-white dark:bg-[#13153A] flex flex-wrap items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-2xl bg-slate-100 dark:bg-[#191D4D] text-slate-800 dark:text-white font-extrabold text-sm border-2 border-slate-950/20 dark:border-[#3A4096] cursor-pointer"
          >
            Annuler
          </button>

          <button
            type="button"
            onClick={handleConfirmSave}
            className="pop-btn inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_4px_0_#09091a] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer les modifications</span>
          </button>
        </div>
      </div>
    </div>
  );
};
