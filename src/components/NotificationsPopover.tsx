import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar,
  CheckCheck,
  Layers,
  MessageSquare,
  MoonStar,
  SlidersHorizontal,
  Swords,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AppState,
  NotificationCategory,
  NotificationPreferences,
  SharedFlashcardGroupRecord,
} from '../types';
import { CloudFriendRequest, CloudReportItem, CloudRoom } from '../services/firebaseService';

export interface AppNotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  targetTab: 'friends' | 'flashcards' | 'planning' | 'profile';
  isFeedbackModal?: boolean;
  read: boolean;
}

const WEEK_DAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export function isWithinQuietHours(prefs: NotificationPreferences, now = new Date()): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const [sh, sm] = prefs.quietStart.split(':').map(Number);
  const [eh, em] = prefs.quietEnd.split(':').map(Number);
  if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) {
    return false;
  }
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (startMin <= endMin) {
    return currentMin >= startMin && currentMin < endMin;
  }
  return currentMin >= startMin || currentMin < endMin;
}

export function computeAppNotifications(params: {
  state: AppState;
  currentUid?: string;
  cloudRequests: CloudFriendRequest[];
  cloudRooms: CloudRoom[];
  incomingSharedGroups: SharedFlashcardGroupRecord[];
  cloudReports: CloudReportItem[];
}): AppNotificationItem[] {
  const {
    state,
    currentUid,
    cloudRequests,
    cloudRooms,
    incomingSharedGroups,
    cloudReports,
  } = params;
  const readSet = new Set(state.readNotificationIds);
  const prefs = state.notificationPrefs;
  const items: AppNotificationItem[] = [];

  if (prefs.categories.friendRequests) {
    cloudRequests
      .filter((r) => r.status === 'pending' && r.toUid === currentUid)
      .forEach((r) => {
        const id = `notif-req-${r.id}`;
        items.push({
          id,
          category: 'friendRequests',
          title: 'Nouvelle demande d’ami',
          body: `${r.fromName} souhaite devenir ton ami sur QuizFlash.`,
          targetTab: 'friends',
          read: readSet.has(id),
        });
      });
  }

  if (prefs.categories.challenges) {
    cloudRooms
      .filter((room) => room.status !== 'finished' && room.hostUid !== currentUid)
      .forEach((room) => {
        const id = `notif-room-${room.code}`;
        items.push({
          id,
          category: 'challenges',
          title: `Défi en direct : ${room.hostName}`,
          body: `${room.chapterTitle} (${room.code}) t’attend dans Amis !`,
          targetTab: 'friends',
          read: readSet.has(id),
        });
      });

    state.challenges
      .filter((ch) => ch.status === 'pending')
      .slice(0, 3)
      .forEach((ch) => {
        const id = `notif-ch-${ch.id}`;
        items.push({
          id,
          category: 'challenges',
          title: `Défi ${ch.code} prêt`,
          body: `${ch.chapterTitle} — Objectif ${ch.targetScore}%`,
          targetTab: 'friends',
          read: readSet.has(id),
        });
      });
  }

  if (prefs.categories.sharedGroups) {
    incomingSharedGroups
      .filter((s) => s.status === 'pending')
      .forEach((share) => {
        const id = `notif-share-${share.id}`;
        items.push({
          id,
          category: 'sharedGroups',
          title: 'Groupe de Flashcards reçu',
          body: `${share.senderName} t’a envoyé « ${share.groupName} » (${share.cards.length} cartes).`,
          targetTab: 'flashcards',
          read: readSet.has(id),
        });
      });
  }

  if (prefs.categories.plannerReminders) {
    const todayIdx = new Date().getDay();
    const todayName = WEEK_DAYS[todayIdx];
    const tomorrowName = WEEK_DAYS[(todayIdx + 1) % 7];
    state.plannerTasks
      .filter((t) => !t.done && (t.day === todayName || t.day === tomorrowName))
      .slice(0, 4)
      .forEach((t) => {
        const id = `notif-plan-${t.id}`;
        items.push({
          id,
          category: 'plannerReminders',
          title: `Séance ${t.day === todayName ? 'aujourd’hui' : 'demain'}`,
          body: `${t.title} (${t.durationMin} min)`,
          targetTab: 'planning',
          read: readSet.has(id),
        });
      });
  }

  if (prefs.categories.reportUpdates) {
    cloudReports
      .filter((r) => r.status !== 'enregistre' || Boolean(r.adminNote))
      .slice(0, 4)
      .forEach((r) => {
        const id = `notif-rep-${r.id}-${r.status}`;
        items.push({
          id,
          category: 'reportUpdates',
          title:
            r.status === 'resolu'
              ? 'Signalement résolu'
              : 'Mise à jour sur ton signalement',
          body: r.adminNote ? `${r.title} : ${r.adminNote}` : r.title,
          targetTab: 'profile',
          isFeedbackModal: true,
          read: readSet.has(id),
        });
      });
  }

  return items;
}

const CATEGORY_META: {
  id: NotificationCategory;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'friendRequests',
    label: 'Demandes d’amis',
    desc: 'Invitations reçues par code ami',
    icon: <UserPlus className="w-4 h-4 text-emerald-500" />,
  },
  {
    id: 'challenges',
    label: 'Défis multijoueurs',
    desc: 'Salons et défis lancés avec tes amis',
    icon: <Swords className="w-4 h-4 text-violet-500" />,
  },
  {
    id: 'sharedGroups',
    label: 'Groupes de Flashcards partagés',
    desc: 'Paquets envoyés par tes amis acceptés',
    icon: <Layers className="w-4 h-4 text-amber-500" />,
  },
  {
    id: 'plannerReminders',
    label: 'Rappels du planning',
    desc: 'Séances prévues aujourd’hui ou demain',
    icon: <Calendar className="w-4 h-4 text-indigo-500" />,
  },
  {
    id: 'reportUpdates',
    label: 'Réponses aux signalements',
    desc: 'Suivi de tes retours et corrections de questions',
    icon: <MessageSquare className="w-4 h-4 text-cyan-500" />,
  },
];

interface NotificationsPopoverProps {
  state: AppState;
  notifications: AppNotificationItem[];
  onClose: () => void;
  onMarkAllRead: (ids: string[]) => void;
  onMarkOneRead: (id: string) => void;
  onUpdatePrefs: (prefs: NotificationPreferences) => void;
  onOpenTarget: (tab: 'friends' | 'flashcards' | 'planning' | 'profile', isFeedback?: boolean) => void;
}

export const NotificationsPopover: React.FC<NotificationsPopoverProps> = ({
  state,
  notifications,
  onClose,
  onMarkAllRead,
  onMarkOneRead,
  onUpdatePrefs,
  onOpenTarget,
}) => {
  const [tab, setTab] = useState<'list' | 'settings'>('list');
  const prefs = state.notificationPrefs;
  const quietNow = useMemo(() => isWithinQuietHours(prefs), [prefs]);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const categoryIcon = (cat: NotificationCategory) =>
    CATEGORY_META.find((c) => c.id === cat)?.icon ?? <Bell className="w-4 h-4" />;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Centre de notifications"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-end p-3 sm:p-5 pt-16"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_8px_0_#09091a] overflow-hidden flex flex-col max-h-[82vh]">
        {/* Header */}
        <div className="p-4 border-b-2 border-slate-950/15 dark:border-[#2C3174] bg-[#FFFDF5] dark:bg-[#0D0F2B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {prefs.allMuted ? (
              <BellOff className="w-5 h-5 text-slate-400" />
            ) : (
              <Bell className="w-5 h-5 text-amber-500" />
            )}
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              Notifications {unreadCount > 0 && !prefs.allMuted ? `(${unreadCount})` : ''}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab((t) => (t === 'list' ? 'settings' : 'list'))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                tab === 'settings'
                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                  : 'bg-[#EFE2BC] dark:bg-[#191D4D] text-slate-900 dark:text-white border-slate-950/25'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{tab === 'settings' ? 'Retour' : 'Réglages'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-8 h-8 rounded-xl bg-white dark:bg-[#191D4D] border-2 border-slate-950/30 dark:border-[#3D449E] flex items-center justify-center text-slate-900 dark:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'list' ? (
            <>
              {(prefs.allMuted || quietNow) && (
                <div className="p-3 rounded-2xl bg-[#EFE2BC] dark:bg-[#191D4D] border border-slate-950/20 text-xs font-bold text-slate-800 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <MoonStar className="w-4 h-4 shrink-0" />
                    {prefs.allMuted
                      ? 'Toutes les notifications sont désactivées.'
                      : `Heures calmes actives (${prefs.quietStart} → ${prefs.quietEnd}).`}
                  </span>
                  {prefs.allMuted && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePrefs({ ...prefs, allMuted: false })
                      }
                      className="underline font-extrabold cursor-pointer shrink-0"
                    >
                      Réactiver
                    </button>
                  )}
                </div>
              )}

              {notifications.length > 0 && unreadCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Tout marquer comme lu</span>
                  </button>
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Bell className="w-8 h-8 text-amber-500 mx-auto opacity-80" />
                  <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                    Aucune notification pour le moment
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Tu seras prévenu ici pour les invitations d’amis, défis, groupes partagés, rappels du planning et réponses à tes avis.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onMarkOneRead(item.id);
                        onOpenTarget(item.targetTab, item.isFeedbackModal);
                        onClose();
                      }}
                      className={`w-full p-3 rounded-2xl border-2 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        item.read
                          ? 'bg-white/75 dark:bg-[#0D0F2B]/70 border-slate-950/15 dark:border-[#282D6B] opacity-75'
                          : 'bg-white dark:bg-[#171A4A] border-slate-950 dark:border-amber-400 shadow-[0_2px_0_#09091a]'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-xl bg-[#EFE2BC] dark:bg-[#0D0F2B] border border-slate-950/20 flex items-center justify-center shrink-0 mt-0.5">
                        {categoryIcon(item.category)}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-slate-950 dark:text-white truncate">
                            {item.title}
                          </p>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-amber-400 border border-slate-950 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                          {item.body}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* Mute all */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                    Tout désactiver
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Coupe toutes les pastilles de notification sans perdre tes données.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrefs({ ...prefs, allMuted: !prefs.allMuted })
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-slate-950 cursor-pointer ${
                    prefs.allMuted
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-400 text-slate-950'
                  }`}
                >
                  {prefs.allMuted ? 'Désactivées' : 'Actives'}
                </button>
              </div>

              {/* Quiet Hours */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                      Heures calmes (ne pas déranger)
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Cache les alertes le soir ou pendant les cours.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({
                        ...prefs,
                        quietHoursEnabled: !prefs.quietHoursEnabled,
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-slate-950 cursor-pointer ${
                      prefs.quietHoursEnabled
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-200 dark:bg-[#191D4D] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {prefs.quietHoursEnabled ? 'Activé' : 'Désactivé'}
                  </button>
                </div>

                {prefs.quietHoursEnabled && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 space-y-1">
                      <span>Début</span>
                      <input
                        type="time"
                        value={prefs.quietStart}
                        onChange={(e) =>
                          onUpdatePrefs({ ...prefs, quietStart: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FFF8E7] dark:bg-[#13153A] border border-slate-950/25 dark:border-[#3A4096] font-mono-num"
                      />
                    </label>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 space-y-1">
                      <span>Fin</span>
                      <input
                        type="time"
                        value={prefs.quietEnd}
                        onChange={(e) =>
                          onUpdatePrefs({ ...prefs, quietEnd: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FFF8E7] dark:bg-[#13153A] border border-slate-950/25 dark:border-[#3A4096] font-mono-num"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Categories */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Catégories autorisées
                </p>
                {CATEGORY_META.map((cat) => {
                  const enabled = prefs.categories[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        onUpdatePrefs({
                          ...prefs,
                          categories: {
                            ...prefs.categories,
                            [cat.id]: !enabled,
                          },
                        })
                      }
                      className="w-full p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/20 dark:border-[#2C3174] flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0">{cat.icon}</span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-950 dark:text-white truncate">
                            {cat.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {cat.desc}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                          enabled
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-200 dark:bg-[#191D4D] text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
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
  );
};
