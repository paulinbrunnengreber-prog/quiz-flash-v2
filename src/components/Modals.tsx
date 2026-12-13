import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  Settings2,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { AppState, GradeLevel, SubjectId } from '../types';
import { PLANET_SUBJECTS } from '../data/curriculum';
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';

interface AuthModalProps {
  state: AppState;
  firebaseUser: FirebaseUser | null;
  onClose: () => void;
  onSaveProfile: (name: string, grade: GradeLevel, parentalConsent: boolean) => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
}

type AuthTab = 'signin' | 'signup' | 'reset';

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/popup-closed-by-user':
      return 'Fenêtre de connexion Google fermée avant la fin.';
    case 'auth/popup-blocked':
      return 'La fenêtre de connexion Google a été bloquée par le navigateur. Autorise les pop-ups pour ce site puis réessaie.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return `Ce domaine${host ? ` (${host})` : ''} n’est pas autorisé dans Firebase Authentication. Ajoute-le dans Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail/mot de passe doit être activée dans la console Firebase (Authentication → Sign-in method). Tu peux utiliser Google en un clic dès maintenant.';
    case 'auth/requires-recent-login':
      return 'Pour supprimer ton compte en toute sécurité, reconnecte-toi puis réessaie.';
    default:
      return err instanceof Error ? err.message : 'Une erreur de connexion est survenue.';
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  state,
  firebaseUser,
  onClose,
  onSaveProfile,
  onSignOut,
  onDeleteAccount,
}) => {
  const [authTab, setAuthTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState(firebaseUser?.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password reset / update when signed in
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [name, setName] = useState(
    state.profile.name === 'Explorateur' ? '' : state.profile.name
  );
  const [grade, setGrade] = useState<GradeLevel>(state.profile.grade);
  const [parentalConsent, setParentalConsent] = useState(
    state.profile.parentalConsentConfirmed
  );

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (authTab === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMsg('E-mail de réinitialisation envoyé ! Vérifie ta boîte de réception.');
      } else if (authTab === 'signup') {
        if (password !== confirmPassword) {
          setErrorMsg('Les deux mots de passe ne correspondent pas.');
          setLoading(false);
          return;
        }
        if (!parentalConsent) {
          setErrorMsg(
            'Pour les moins de 15 ans, la confirmation de l’accord parental est requise avant de créer un compte.'
          );
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = name.trim() || 'Explorateur';
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user).catch(() => {});
        onSaveProfile(cleanName, grade, parentalConsent);
        setInfoMsg('Compte créé ! Un e-mail de vérification a été envoyé.');
        onClose();
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onClose();
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('La confirmation du nouveau mot de passe ne correspond pas.');
      return;
    }
    setLoading(true);
    try {
      await updatePassword(firebaseUser, newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
      setShowChangePassword(false);
      setInfoMsg('Mot de passe mis à jour avec succès !');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendEmailVerification(firebaseUser);
      setInfoMsg('E-mail de vérification renvoyé.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(name.trim() || 'Explorateur', grade, parentalConsent);
    onClose();
  };

  const handleSignOutClick = async () => {
    setLoading(true);
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      onSignOut();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await onDeleteAccount();
      onClose();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3D4396] p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {firebaseUser ? 'Mon compte synchronisé' : 'Connexion & Compte'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {firebaseUser ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-1 text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                Connecté : {firebaseUser.email || state.profile.name}
              </p>
              <p className="text-slate-500 dark:text-slate-400 font-mono-num">
                Code ami privé : {state.profile.friendCode}
              </p>
              {!firebaseUser.emailVerified && firebaseUser.email && (
                <div className="pt-1 flex items-center justify-between gap-2 text-amber-600 dark:text-amber-300">
                  <span>E-mail non encore vérifié</span>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    className="underline font-bold cursor-pointer"
                  >
                    Renvoyer le lien
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Prénom ou pseudo (profil privé par défaut)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Paulin"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
                />
              </div>

              <GalaxySelect
                label="Ta classe (6e à Terminale)"
                value={grade}
                onChange={(val) => setGrade(val as GradeLevel)}
                searchable={false}
                options={ALL_GRADES.map((g) => ({
                  value: g,
                  label: `Niveau ${GRADE_LABELS[g]}`,
                }))}
              />

              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                <input
                  type="checkbox"
                  checked={parentalConsent}
                  onChange={(e) => setParentalConsent(e.target.checked)}
                  className="mt-0.5 accent-amber-400"
                />
                <span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 inline mr-1" />
                  Si j’ai moins de 15 ans, je confirme utiliser QuizFlash avec l’accord d’un parent ou représentant légal.
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="pop-btn w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                Enregistrer les modifications
              </button>
            </form>

            {/* Change Password Section with Eye Toggles */}
            {firebaseUser.providerData.some((p) => p.providerId === 'password') && (
              <div className="pt-2 border-t border-slate-200 dark:border-[#282D6B] space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword((v) => !v);
                    setShowNewPassword(false);
                    setShowConfirmNewPassword(false);
                  }}
                  className="text-xs font-bold text-indigo-600 dark:text-amber-300 hover:underline cursor-pointer flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {showChangePassword
                      ? 'Masquer la modification du mot de passe'
                      : 'Réinitialiser / modifier mon mot de passe'}
                  </span>
                </button>

                {showChangePassword && (
                  <form onSubmit={handleUpdatePasswordSubmit} className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Nouveau mot de passe
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="6 caractères minimum"
                          className="w-full pl-9 pr-11 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#2F3478] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((v) => !v)}
                          aria-label={
                            showNewPassword
                              ? 'Masquer le nouveau mot de passe'
                              : 'Afficher le nouveau mot de passe'
                          }
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Confirmer le nouveau mot de passe
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showConfirmNewPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Retape ton nouveau mot de passe"
                          className="w-full pl-9 pr-11 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#2F3478] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPassword((v) => !v)}
                          aria-label={
                            showConfirmNewPassword
                              ? 'Masquer la confirmation du nouveau mot de passe'
                              : 'Afficher la confirmation du nouveau mot de passe'
                          }
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer"
                        >
                          {showConfirmNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="pop-btn w-full py-2 px-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-bold border-2 border-slate-950 cursor-pointer"
                    >
                      Enregistrer le mot de passe
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-[#282D6B] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSignOutClick}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#191C4A] text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#32377A] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Se déconnecter</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer mon compte</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteConfirm}
                    disabled={loading}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirmer la suppression
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="pop-btn w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-amber-400 border border-slate-950 flex items-center justify-center text-xs font-black">
                G
              </span>
              <span>Continuer avec Google</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#292E6B]" />
              <span>ou par e-mail</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#292E6B]" />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'signin', label: 'Connexion' },
                  { id: 'signup', label: 'Inscription' },
                  { id: 'reset', label: 'Oublié ?' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setShowPassword(false);
                    setShowConfirmPassword(false);
                    setAuthTab(tab.id);
                  }}
                  className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    authTab === tab.id
                      ? 'bg-violet-500 text-white border-2 border-slate-950'
                      : 'bg-slate-100 dark:bg-[#191C4A] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              {authTab === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Ton prénom ou pseudo
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Paulin"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="eleve@exemple.fr"
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />
                </div>
              </div>

              {authTab !== 'reset' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 caractères minimum"
                      className="w-full pl-9 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? 'Masquer le mot de passe'
                          : 'Afficher le mot de passe'
                      }
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {authTab === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Confirmer le mot de passe
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Retape ton mot de passe"
                        className="w-full pl-9 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword
                            ? 'Masquer la confirmation du mot de passe'
                            : 'Afficher la confirmation du mot de passe'
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <GalaxySelect
                    label="Ta classe"
                    value={grade}
                    onChange={(val) => setGrade(val as GradeLevel)}
                    compact
                    searchable={false}
                    options={ALL_GRADES.map((g) => ({
                      value: g,
                      label: `Niveau ${GRADE_LABELS[g]}`,
                    }))}
                  />

                  <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer p-2.5 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                    <input
                      type="checkbox"
                      checked={parentalConsent}
                      onChange={(e) => setParentalConsent(e.target.checked)}
                      className="mt-0.5 accent-amber-400"
                    />
                    <span>
                      Je confirme avoir l’accord parental si j’ai moins de 15 ans (RGPD).
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="pop-btn w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                {loading
                  ? 'Chargement...'
                  : authTab === 'signup'
                    ? 'Créer mon compte'
                    : authTab === 'reset'
                      ? 'Envoyer le lien de récupération'
                      : 'Se connecter'}
              </button>
            </form>

            {/* Local Guest Mode Config */}
            <form
              onSubmit={handleProfileSave}
              className="pt-3 border-t border-slate-200 dark:border-[#282D6B] space-y-2.5"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ou rester en mode invité local
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Pseudo local (sans compte)"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-[#191C4A] text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
                >
                  Mode invité
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

interface CustomizeGalaxyModalProps {
  state: AppState;
  onClose: () => void;
  onUpdateGrade: (grade: GradeLevel) => void;
  onToggleSubject: (subjectId: SubjectId) => void;
}

export const CustomizeGalaxyModal: React.FC<CustomizeGalaxyModalProps> = ({
  state,
  onClose,
  onUpdateGrade,
  onToggleSubject,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
    <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3D4396] p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Settings2 className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Modifier ma galaxie
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <GalaxySelect
        label="Niveau scolaire (6e à Terminale)"
        value={state.profile.grade}
        onChange={(val) => onUpdateGrade(val as GradeLevel)}
        searchable={false}
        options={ALL_GRADES.map((g) => ({
          value: g,
          label: `Niveau ${GRADE_LABELS[g]}`,
          subtitle: 'Programme officiel 2026-2027',
        }))}
      />

      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Matières affichées sur ton accueil
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PLANET_SUBJECTS.map((planet) => {
            const active = state.profile.enabledSubjects.includes(planet.id);
            return (
              <button
                key={planet.id}
                type="button"
                onClick={() => onToggleSubject(planet.id)}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer ${
                  active
                    ? 'bg-indigo-50 dark:bg-[#181C4C] border-indigo-400'
                    : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#25295E] opacity-60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlanetIcon subjectId={planet.id} size={28} />
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {planet.name}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-indigo-600 dark:text-amber-300">
                  {active ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="pop-btn w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
      >
        Enregistrer ma galaxie
      </button>
    </div>
  </div>
);
