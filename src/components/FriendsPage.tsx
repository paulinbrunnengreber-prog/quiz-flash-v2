import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  Flame,
  Handshake,
  Layers,
  Link2,
  PauseCircle,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AppState,
  MultiplayerModeId,
  SharedFlashcardGroupRecord,
  SubjectId,
} from '../types';
import { PLANET_SUBJECTS, getSubjectById } from '../data/curriculum';
import { DEFAULT_PROFILE_CUSTOMIZATION } from '../data/cosmetics';
import {
  CloudFriendRequest,
  CloudGroup,
  CloudRoom,
  CloudRoomScore,
  fetchFriendProfile,
  SharedFriendProfile,
  subscribeRoomScores,
} from '../services/firebaseService';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';
import { ProfileCardView } from './AvatarCanvas';
import { GuestNoticeCard } from './GuestNoticeCard';

interface FriendsPageProps {
  state: AppState;
  isGuest?: boolean;
  isCloudSignedIn: boolean;
  currentUid?: string;
  cloudRequests: CloudFriendRequest[];
  cloudRooms: CloudRoom[];
  cloudGroups: CloudGroup[];
  incomingSharedGroups?: SharedFlashcardGroupRecord[];
  onRespondSharedGroup?: (
    share: SharedFlashcardGroupRecord,
    action: 'accept' | 'refuse'
  ) => Promise<void>;
  onLaunchSharedGroupCoopByShare?: (share: SharedFlashcardGroupRecord) => void;
  onSendFriendInviteByCode: (code: string) => Promise<void>;
  onRespondFriendRequest: (requestId: string, status: 'accepted' | 'blocked') => Promise<void>;
  onBlockLocalFriend: (friendId: string) => void;
  onCreateGroup: (name: string) => Promise<void>;
  onJoinGroupByCode: (code: string) => Promise<void>;
  onLaunchChallenge: (challengeOrRoomCode: string, isRoom?: boolean) => void;
  onCreateChallenge: (
    subjectId: SubjectId,
    mode: MultiplayerModeId,
    targetScore: number
  ) => Promise<void>;
  onJoinRoomByCode: (code: string) => Promise<void>;
  onOpenConnectPrompt: () => void;
}

const MULTIPLAYER_MODES: {
  id: MultiplayerModeId;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'eclair',
    label: 'Défi éclair',
    desc: '5 questions chronométrées pour battre le chrono',
    icon: <Zap className="w-4 h-4 text-amber-400" />,
  },
  {
    id: 'boss',
    label: 'Défi boss',
    desc: 'Série difficile à 80 % minimum pour vaincre le boss',
    icon: <Crown className="w-4 h-4 text-orange-400" />,
  },
  {
    id: 'piege',
    label: 'Quiz piège',
    desc: 'Questions à pièges classiques des contrôles',
    icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
  },
  {
    id: 'pote',
    label: 'Défi ton pote',
    desc: 'Envoie un code privé à un ami sur un chapitre',
    icon: <Users className="w-4 h-4 text-cyan-400" />,
  },
  {
    id: 'duel',
    label: 'Duel en direct',
    desc: 'Affrontement score contre score sur la même série',
    icon: <Swords className="w-4 h-4 text-violet-400" />,
  },
  {
    id: 'coop',
    label: 'Révision coopérative',
    desc: 'Objectif commun d’équipe à atteindre ensemble',
    icon: <Handshake className="w-4 h-4 text-emerald-400" />,
  },
  {
    id: 'tournoi',
    label: 'Tournois privés',
    desc: 'Classement fermé entre amis d’un même groupe',
    icon: <Trophy className="w-4 h-4 text-yellow-400" />,
  },
];

const LiveRoomLeaderboard: React.FC<{ roomCode: string }> = ({ roomCode }) => {
  const [scores, setScores] = useState<CloudRoomScore[]>([]);

  useEffect(() => {
    const unsub = subscribeRoomScores(roomCode, setScores);
    return unsub;
  }, [roomCode]);

  if (scores.length === 0) return null;

  return (
    <div className="rounded-xl p-2.5 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-1.5">
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Classement en direct ({scores.length})
      </p>
      {scores.map((sc, idx) => (
        <div
          key={sc.uid}
          className="flex items-center justify-between gap-2 text-xs font-mono-num"
        >
          <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
            #{idx + 1} {sc.displayName}
            {sc.paused && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-amber-500">
                <PauseCircle className="w-3 h-3" /> Pause
              </span>
            )}
          </span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
            {sc.scorePercent}% ({sc.correctCount}/{sc.totalCount})
          </span>
        </div>
      ))}
    </div>
  );
};

export const FriendsPage: React.FC<FriendsPageProps> = ({
  state,
  isGuest = false,
  isCloudSignedIn,
  currentUid,
  cloudRequests,
  cloudRooms,
  cloudGroups,
  incomingSharedGroups = [],
  onRespondSharedGroup,
  onLaunchSharedGroupCoopByShare,
  onSendFriendInviteByCode,
  onRespondFriendRequest,
  onBlockLocalFriend,
  onCreateGroup,
  onJoinGroupByCode,
  onLaunchChallenge,
  onCreateChallenge,
  onJoinRoomByCode,
  onOpenConnectPrompt,
}) => {
  const [selectedMode, setSelectedMode] = useState<MultiplayerModeId>('pote');
  const [subjectId, setSubjectId] = useState<SubjectId>('maths');
  const [targetScore, setTargetScore] = useState(80);

  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [joinRoomInput, setJoinRoomInput] = useState('');
  const [groupName, setGroupName] = useState('');
  const [joinGroupInput, setJoinGroupInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Friend profile modal state
  const [viewingFriendName, setViewingFriendName] = useState<string | null>(null);
  const [loadingFriendProfile, setLoadingFriendProfile] = useState(false);
  const [viewedFriendProfile, setViewedFriendProfile] =
    useState<SharedFriendProfile | null>(null);
  const [friendProfileError, setFriendProfileError] = useState<string | null>(
    null
  );

  const openFriendProfile = async (targetUid: string, friendName: string) => {
    setViewingFriendName(friendName);
    setViewedFriendProfile(null);
    setFriendProfileError(null);
    setLoadingFriendProfile(true);
    try {
      const profile = await fetchFriendProfile(targetUid);
      setViewedFriendProfile(profile);
    } catch {
      setFriendProfileError(
        'Impossible de charger le profil de cet ami pour le moment.'
      );
    } finally {
      setLoadingFriendProfile(false);
    }
  };

  const activeLocalFriends = state.friends.filter((f) => !f.blocked);
  const pendingIncoming = cloudRequests.filter(
    (r) => r.status === 'pending' && r.toUid === currentUid
  );
  const acceptedCloudFriends = cloudRequests.filter((r) => r.status === 'accepted');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddFriendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt();
      return;
    }
    if (!friendCodeInput.trim()) return;
    setStatusFeedback(null);
    setBusy(true);
    try {
      await onSendFriendInviteByCode(friendCodeInput.trim().toUpperCase());
      setFriendCodeInput('');
      setStatusFeedback('Invitation envoyée avec succès !');
    } catch (err) {
      setStatusFeedback(
        err instanceof Error ? err.message : 'Impossible de trouver ce code ami.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt();
      return;
    }
    if (!joinRoomInput.trim()) return;
    setStatusFeedback(null);
    setBusy(true);
    try {
      await onJoinRoomByCode(joinRoomInput.trim().toUpperCase());
      setJoinRoomInput('');
      setStatusFeedback('Salon rejoint en temps réel !');
    } catch (err) {
      setStatusFeedback(
        err instanceof Error ? err.message : 'Salon introuvable.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt();
      return;
    }
    if (!groupName.trim()) return;
    setBusy(true);
    try {
      await onCreateGroup(groupName.trim());
      setGroupName('');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt();
      return;
    }
    if (!joinGroupInput.trim()) return;
    setStatusFeedback(null);
    setBusy(true);
    try {
      await onJoinGroupByCode(joinGroupInput.trim().toUpperCase());
      setJoinGroupInput('');
      setStatusFeedback('Groupe rejoint !');
    } catch (err) {
      setStatusFeedback(
        err instanceof Error ? err.message : 'Groupe introuvable.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Multijoueur gratuit · Salons privés synchronisés
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Amis & Défis
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-mono-num">
            Ton code ami :{' '}
            <strong className="text-amber-600 dark:text-amber-300">
              {state.profile.friendCode}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(state.profile.friendCode, 'my-code')}
            className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs border-2 border-slate-950 cursor-pointer"
          >
            {copiedId === 'my-code' ? 'Copié !' : 'Copier'}
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div className="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-900 dark:text-amber-200">
          {statusFeedback}
        </div>
      )}

      {/* Sync notice if not signed in */}
      {(isGuest || !isCloudSignedIn) && (
        <GuestNoticeCard
          title="Amis & défis multijoueurs (compte connecté requis)"
          description="Connecte-toi gratuitement pour ajouter des amis par code privé, créer des salons en direct et partager tes groupes de flashcards."
          onConnect={onOpenConnectPrompt}
        />
      )}

      {/* 7 Game Modes */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          Modes de jeu entre amis
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {MULTIPLAYER_MODES.map((m) => {
            const active = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMode(m.id)}
                className={`p-3.5 rounded-2xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-50 dark:bg-[#1C2058] border-amber-400 ring-2 ring-amber-400/35'
                    : 'bg-white dark:bg-[#121436] border-slate-200 dark:border-[#292E6B] hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900 dark:text-white">
                  {m.icon}
                  <span>{m.label}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Challenge Launcher & Active Rooms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <div className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Créer un salon ({MULTIPLAYER_MODES.find((m) => m.id === selectedMode)?.label})
            </h2>

            <div className="space-y-3">
              <GalaxySelect
                label="Matière"
                value={subjectId}
                onChange={(val) => setSubjectId(val as SubjectId)}
                searchable={false}
                options={PLANET_SUBJECTS.map((s) => ({
                  value: s.id,
                  label: s.name,
                  subtitle: s.subtitle,
                  subjectId: s.id,
                }))}
              />

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono-num">
                  Objectif à battre : {targetScore}%
                </label>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={10}
                  value={targetScore}
                  onChange={(e) => setTargetScore(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <button
                type="button"
                disabled={busy || isGuest}
                onClick={() =>
                  isGuest
                    ? onOpenConnectPrompt()
                    : onCreateChallenge(subjectId, selectedMode, targetScore)
                }
                className="pop-btn min-h-[44px] w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span>{isGuest ? 'Connexion requise' : 'Créer le salon privé'}</span>
              </button>
            </div>
          </div>

          {isCloudSignedIn && (
            <form
              onSubmit={handleJoinRoomSubmit}
              className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex gap-2"
            >
              <input
                type="text"
                required
                value={joinRoomInput}
                onChange={(e) => setJoinRoomInput(e.target.value)}
                placeholder="Rejoindre un salon (code QF-...)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-mono-num"
              />
              <button
                type="submit"
                disabled={busy}
                className="pop-btn px-4 py-2 rounded-xl bg-violet-500 text-white text-xs font-bold border-2 border-slate-950 cursor-pointer"
              >
                Rejoindre
              </button>
            </form>
          )}
        </div>

        {/* Live Cloud Rooms OR Local Challenges */}
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {isCloudSignedIn
              ? `Salons multijoueurs en direct (${cloudRooms.length})`
              : `Mes défis locaux (${state.challenges.length})`}
          </h2>

          {isCloudSignedIn ? (
            cloudRooms.length === 0 ? (
              <div className="rounded-2xl p-6 bg-white dark:bg-[#121436] border border-dashed border-slate-300 dark:border-[#32377A] text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun salon en cours. Crée un salon ou colle le code d’un ami pour démarrer un duel en direct.
              </div>
            ) : (
              cloudRooms.map((room) => {
                const subj = getSubjectById(room.subjectId);
                const modeLabel =
                  MULTIPLAYER_MODES.find((m) => m.id === room.mode)?.label ?? 'Défi';
                return (
                  <div
                    key={room.code}
                    className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PlanetIcon subjectId={subj.id} size={38} />
                        <div>
                          <p className="text-xs font-bold text-amber-600 dark:text-amber-300 font-mono-num">
                            {modeLabel} · {room.code} · Hôte : {room.hostName}
                          </p>
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {subj.name} — {room.chapterTitle}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                            Objectif : {room.targetScore}% · {room.participantUids.length} joueur(s)
                          </p>
                        </div>
                      </div>
                    </div>

                    <LiveRoomLeaderboard roomCode={room.code} />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLaunchChallenge(room.code, true)}
                        className="pop-btn flex-1 py-2 px-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs border-2 border-slate-950 cursor-pointer"
                      >
                        Jouer dans ce salon
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(`${window.location.origin}/?defi=${room.code}`, room.code)
                        }
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-[#32377A] cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>{copiedId === room.code ? 'Lien copié !' : 'Inviter'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            state.challenges.map((ch) => {
              const subj = getSubjectById(ch.subjectId);
              const modeLabel =
                MULTIPLAYER_MODES.find((m) => m.id === ch.mode)?.label ?? 'Défi';
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <PlanetIcon subjectId={subj.id} size={38} />
                      <div>
                        <p className="text-xs font-bold text-amber-600 dark:text-amber-300 font-mono-num">
                          {modeLabel} · {ch.code} · {ch.challengerName}
                        </p>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {subj.name} — {ch.chapterTitle}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                          Objectif : {ch.targetScore}%
                          {ch.myScore !== undefined ? ` · Ton score : ${ch.myScore}%` : ''}
                        </p>
                      </div>
                    </div>
                    {ch.status === 'won' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                        <CheckCircle2 className="w-4 h-4" />
                        Gagné
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLaunchChallenge(ch.id, false)}
                      className="pop-btn flex-1 py-2 px-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs border-2 border-slate-950 cursor-pointer"
                    >
                      {ch.status === 'won' ? 'Rejouer' : 'Jouer ce défi'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${window.location.origin}/?defi=${ch.code}`, ch.id)
                      }
                      className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-[#32377A] cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{copiedId === ch.id ? 'Lien copié !' : 'Inviter'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Friends & Private Groups (Real Firestore + No Fake Users) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-amber-500" />
            <span>Ajouter un ami par code privé</span>
          </h2>

          <form onSubmit={handleAddFriendSubmit} className="flex gap-2">
            <input
              type="text"
              required
              value={friendCodeInput}
              onChange={(e) => setFriendCodeInput(e.target.value)}
              placeholder="Code ami (ex: QF-AB12CD)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-mono-num text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="pop-btn py-2 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm border-2 border-slate-950 cursor-pointer"
            >
              Inviter
            </button>
          </form>

          {pendingIncoming.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#282D6B]">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                Demandes reçues ({pendingIncoming.length})
              </p>
              {pendingIncoming.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-xl bg-amber-50 dark:bg-[#1A1D4D] border border-amber-300 dark:border-amber-500/40 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {req.fromName} souhaite devenir ami
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest(req.id, 'accepted')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Accepter
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest(req.id, 'blocked')}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-xs font-bold cursor-pointer"
                    >
                      Bloquer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isCloudSignedIn ? (
            acceptedCloudFriends.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aucun ami connecté pour le moment. Partage ton code uniquement avec des personnes que tu connais.
              </p>
            ) : (
              <div className="space-y-2">
                {acceptedCloudFriends.map((f) => {
                  const friendName = f.fromUid === currentUid ? f.toName : f.fromName;
                  const friendUid = f.fromUid === currentUid ? f.toUid : f.fromUid;
                  return (
                    <div
                      key={f.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex flex-wrap items-center justify-between gap-2"
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {friendName}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openFriendProfile(friendUid, friendName)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Voir le profil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondFriendRequest(f.id, 'blocked')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Bloquer</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : activeLocalFriends.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aucun ami ajouté pour le moment. Connecte-toi pour envoyer et recevoir de vraies invitations.
            </p>
          ) : (
            <div className="space-y-2">
              {activeLocalFriends.map((f) => (
                <div
                  key={f.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{f.name}</p>
                    <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {f.friendCode} · {f.grade}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBlockLocalFriend(f.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-rose-500 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Bloquer</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            <span>Groupes privés de révision</span>
          </h2>

          <form onSubmit={handleCreateGroupSubmit} className="flex gap-2">
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Nom du groupe (ex: Groupe Brevet 3e B)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="pop-btn inline-flex items-center gap-1.5 py-2 px-4 rounded-xl bg-violet-500 text-white font-bold text-sm border-2 border-slate-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Créer</span>
            </button>
          </form>

          {isCloudSignedIn && (
            <form onSubmit={handleJoinGroupSubmit} className="flex gap-2">
              <input
                type="text"
                required
                value={joinGroupInput}
                onChange={(e) => setJoinGroupInput(e.target.value)}
                placeholder="Rejoindre un groupe (code GRP-...)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-mono-num"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-[#191C4A] text-xs font-bold cursor-pointer"
              >
                Rejoindre
              </button>
            </form>
          )}

          {(isCloudSignedIn ? cloudGroups : state.privateGroups).length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crée un groupe privé pour organiser des tournois fermés avec ta classe.
            </p>
          ) : (
            <div className="space-y-2">
              {(isCloudSignedIn ? cloudGroups : state.privateGroups).map((grp) => (
                <div
                  key={grp.inviteCode}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {grp.name}
                    </p>
                    <p className="text-xs font-mono-num text-amber-600 dark:text-amber-300">
                      Code : {grp.inviteCode} · {grp.memberNames.length} membre(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(grp.inviteCode, grp.inviteCode)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-[#1B1F54] text-xs font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedId === grp.inviteCode ? 'Copié' : 'Code'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Shared Flashcard Groups from Friends */}
      {isCloudSignedIn && incomingSharedGroups.length > 0 && (
        <section className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-violet-400 space-y-3">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-500" />
            <span>
              Groupes de Flashcards reçus ({incomingSharedGroups.length})
            </span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {incomingSharedGroups.map((share) => (
              <div
                key={share.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex flex-col justify-between gap-2.5"
              >
                <div>
                  <p className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
                    De {share.senderName} · {share.cards.length} carte
                    {share.cards.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {share.groupName}
                  </p>
                </div>
                {share.status === 'pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!onRespondSharedGroup}
                      onClick={() => void onRespondSharedGroup?.(share, 'accept')}
                      className="pop-btn flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accepter & copier</span>
                    </button>
                    <button
                      type="button"
                      disabled={!onRespondSharedGroup}
                      onClick={() => void onRespondSharedGroup?.(share, 'refuse')}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 text-xs font-bold cursor-pointer"
                    >
                      Refuser
                    </button>
                  </div>
                ) : share.status === 'accepted' ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Copié dans tes Flashcards
                    </span>
                    {onLaunchSharedGroupCoopByShare && share.cards.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => onLaunchSharedGroupCoopByShare(share)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500 text-white text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Réviser ensemble</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-500">
                    Refusé
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Friend Profile Viewer Modal (Privacy-filtered) */}
      {viewingFriendName && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Profil de ${viewingFriendName}`}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-4 sm:p-6 bg-[#FFF8E7] dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-amber-400 shadow-[0_8px_0_#09091a] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                Profil d’ami · {viewingFriendName}
              </p>
              <button
                type="button"
                onClick={() => setViewingFriendName(null)}
                aria-label="Fermer le profil"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#191D4D] border-2 border-slate-950 dark:border-[#3D449E] flex items-center justify-center text-slate-900 dark:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingFriendProfile ? (
              <div className="rounded-3xl p-10 text-center bg-white dark:bg-[#13153A] border-2 border-slate-950/20 space-y-3">
                <Sparkles className="w-8 h-8 text-amber-500 mx-auto animate-pulse" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Chargement du profil...
                </p>
              </div>
            ) : friendProfileError ? (
              <div className="rounded-2xl p-5 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-xs font-bold text-rose-700 dark:text-rose-200">
                {friendProfileError}
              </div>
            ) : viewedFriendProfile ? (
              (() => {
                const p = viewedFriendProfile.privacy;
                const sharedCategoriesCount = [
                  p.showBio,
                  p.showGrade,
                  p.showFavoriteSubjects,
                  p.showStats,
                  p.showBadges,
                  p.showUnlockedPlanets,
                  p.showTitleAndEmoji,
                ].filter(Boolean).length;

                return (
                  <ProfileCardView
                    data={{
                      displayName: viewedFriendProfile.displayName,
                      grade: viewedFriendProfile.grade,
                      customization: viewedFriendProfile.customization,
                      isFriendPreview: true,
                      privacyNotice:
                        sharedCategoriesCount === 0
                          ? 'Cet ami garde ses informations personnelles privées pour le moment.'
                          : 'Seules les informations autorisées par cet ami sont visibles.',
                      progress: {
                        xp: viewedFriendProfile.xp,
                        quizzes: viewedFriendProfile.quizzesCount,
                        flashcards: viewedFriendProfile.masteredFlashcardsCount,
                        unlockedPlanets: viewedFriendProfile.unlockedPlanets,
                        galacticLevel:
                          Math.floor(viewedFriendProfile.xp / 250) + 1,
                        levelProgressPercent: Math.round(
                          ((viewedFriendProfile.xp % 250) / 250) * 100
                        ),
                      },
                    }}
                  />
                );
              })()
            ) : (
              <ProfileCardView
                data={{
                  displayName: viewingFriendName,
                  customization: DEFAULT_PROFILE_CUSTOMIZATION,
                  isFriendPreview: true,
                  privacyNotice:
                    'Ce profil est privé par défaut. Cet ami n’a pas encore activé de partage public entre amis.',
                  progress: {
                    xp: 0,
                    quizzes: 0,
                    flashcards: 0,
                    unlockedPlanets: [],
                    galacticLevel: 1,
                    levelProgressPercent: 0,
                  },
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
