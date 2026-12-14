import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Camera,
  Check,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  Layers,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppState,
  ImportedCourse,
  QuizQuestion,
  SubjectId,
} from '../types';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { getGroupColorTheme, renderGroupIcon } from '../data/flashcardGroups';
import { getSubjectStats } from '../utils/storage';
import { loadSecureImageFromFile, renderCroppedImage } from '../utils/imageSecurity';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect, GalaxySelectOption } from './GalaxySelect';
import { ActiveQuizConfig } from './QuizSessionModal';
import { GuestNoticeCard } from './GuestNoticeCard';

export type CoursesSubTab = 'courses' | 'errors' | 'stats';

export type CourseTargetGroup =
  | { mode: 'existing'; groupId: string }
  | { mode: 'new'; groupName?: string };

interface CoursesPageProps {
  state: AppState;
  isGuest?: boolean;
  onOpenConnectPrompt?: () => void;
  activeSubTab: CoursesSubTab;
  onChangeSubTab: (tab: CoursesSubTab) => void;
  onImportCourse: (
    title: string,
    folder: string,
    subjectId: SubjectId,
    content: string,
    targetGroup: CourseTargetGroup,
    imagePreview?: string
  ) => void;
  onSaveCourseCardsToGroup: (
    course: ImportedCourse,
    targetGroup: CourseTargetGroup
  ) => number;
  onDeleteCourse: (courseId: string) => void;
  onOpenCourseInFlashcards: (course: ImportedCourse) => void;
  onLaunchQuiz: (config: ActiveQuizConfig) => void;
  onLaunchWrongQuestionsQuiz: () => void;
  onMarkErrorResolved: (errorId: string) => void;
}

async function decompressBytes(
  data: Uint8Array,
  format: 'deflate' | 'deflate-raw'
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const sliceCopy = new Uint8Array(data.length);
    sliceCopy.set(data);
    void writer.write(sliceCopy);
    void writer.close();
    const outBuf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(outBuf);
  } catch {
    return null;
  }
}

async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let offset = 0;

  while (offset + 30 < bytes.length) {
    // Local file header signature: 0x04034b50
    if (view.getUint32(offset, true) !== 0x04034b50) {
      offset += 1;
      continue;
    }
    const compression = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));

    if (fileName === 'word/document.xml' && compSize > 0 && dataStart + compSize <= bytes.length) {
      const compressed = bytes.subarray(dataStart, dataStart + compSize);
      let xmlBytes: Uint8Array | null = null;
      if (compression === 0) {
        xmlBytes = compressed;
      } else if (compression === 8) {
        xmlBytes = await decompressBytes(compressed, 'deflate-raw');
      }
      if (xmlBytes) {
        const xml = decoder.decode(xmlBytes);
        return xml
          .replace(/<\/w:p>/g, '\n')
          .replace(/<w:tab\/>/g, ' : ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&apos;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/[ \t]+/g, ' ')
          .replace(/\n\s*\n+/g, '\n')
          .trim();
      }
    }
    offset = Math.max(offset + 1, dataStart + compSize);
  }
  return '';
}

function extractReadableRuns(bytes: Uint8Array): string {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const matches = latin1.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9œŒ€'’.,:;!?()\-/ ]{12,}/g) ?? [];
  return matches
    .map((m) => m.trim())
    .filter((m) => /[a-zà-ÿ]{3,}/i.test(m) && !/^(endobj|stream|endstream|obj|xref|trailer)/i.test(m))
    .slice(0, 80)
    .join('\n');
}

async function extractTextFromPdf(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const collected: string[] = [];

  const extractPdfTextOperators = (source: string) => {
    const tjMatches = source.match(/\(([^()\\]{3,}(?:\\.[^()\\]*)*)\)\s*Tj/g) ?? [];
    for (const m of tjMatches) {
      const inner = m.replace(/\)\s*Tj$/, '').slice(1);
      collected.push(inner.replace(/\\([()\\])/g, '$1'));
    }
    const arrayMatches = source.match(/\[([^\]]+)\]\s*TJ/g) ?? [];
    for (const arr of arrayMatches) {
      const parts = arr.match(/\(([^()\\]+)\)/g) ?? [];
      const joined = parts.map((p) => p.slice(1, -1)).join('');
      if (joined.trim().length > 2) collected.push(joined);
    }
  };

  extractPdfTextOperators(latin1);

  // Also try FlateDecode streams if little raw text was exposed
  if (collected.length < 4) {
    let searchPos = 0;
    let streamCount = 0;
    while (streamCount < 20) {
      const sIdx = latin1.indexOf('stream', searchPos);
      if (sIdx === -1) break;
      const eIdx = latin1.indexOf('endstream', sIdx + 6);
      if (eIdx === -1) break;
      let start = sIdx + 6;
      if (latin1[start] === '\r') start += 1;
      if (latin1[start] === '\n') start += 1;
      if (eIdx > start) {
        const inflated = await decompressBytes(bytes.subarray(start, eIdx), 'deflate');
        if (inflated) {
          extractPdfTextOperators(new TextDecoder('latin1').decode(inflated));
        }
      }
      searchPos = eIdx + 9;
      streamCount += 1;
    }
  }

  const text = collected
    .join(' ')
    .replace(/\s{2,}/g, '\n')
    .trim();

  if (text.length >= 20) return text;
  return extractReadableRuns(bytes);
}

async function extractTextFromCourseFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'txt' || ext === 'md' || ext === 'csv') {
    return await file.text();
  }
  const buffer = await file.arrayBuffer();
  if (ext === 'docx') {
    const extracted = await extractTextFromDocx(buffer);
    if (extracted.trim()) return extracted;
  }
  if (ext === 'pdf') {
    const extracted = await extractTextFromPdf(buffer);
    if (extracted.trim()) return extracted;
  }
  return extractReadableRuns(new Uint8Array(buffer));
}

function buildQuizQuestionsFromCourse(course: ImportedCourse): QuizQuestion[] {
  const cards = course.generatedCards;
  if (cards.length === 0) return [];

  const allBacks = cards.map((c) => c.back);
  const genericDistractors = [
    'Une notion appartenant à un autre chapitre.',
    'Une règle inapplicable dans ce contexte.',
    'Une exception rare hors programme.',
    'Une valeur inverse sans lien avec le cours.',
  ];

  return cards.slice(0, 10).map((card, idx) => {
    const others = allBacks.filter((_, i) => i !== idx);
    const distractors: string[] = [];
    for (const cand of [...others, ...genericDistractors]) {
      if (cand !== card.back && !distractors.includes(cand)) {
        distractors.push(cand);
      }
      if (distractors.length === 3) break;
    }

    const options = [card.back, ...distractors];
    // Deterministic rotation based on index
    const shift = idx % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];
    const correctIndex = rotated.indexOf(card.back);

    return {
      id: `${course.id}-quiz-${idx}`,
      question: card.front,
      options: rotated,
      correctIndex,
      explanation: `D'après ton cours « ${course.title} » : ${card.back}`,
      chapter: course.title,
    };
  });
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  state,
  isGuest = false,
  onOpenConnectPrompt,
  activeSubTab,
  onChangeSubTab,
  onImportCourse,
  onSaveCourseCardsToGroup,
  onDeleteCourse,
  onOpenCourseInFlashcards,
  onLaunchQuiz,
  onLaunchWrongQuestionsQuiz,
  onMarkErrorResolved,
}) => {
  const [courseTitle, setCourseTitle] = useState('');
  const [courseFolder, setCourseFolder] = useState('Contrôle à venir');
  const [courseSubject, setCourseSubject] = useState<SubjectId>('svt');
  const [courseText, setCourseText] = useState('');
  const [scanPreview, setScanPreview] = useState<string | undefined>(undefined);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [folderFilter, setFolderFilter] = useState<string>('all');

  // Target flashcard group when generating cards from a course
  const [selectedGroupOption, setSelectedGroupOption] = useState<string>(
    () => state.flashcardGroups[0]?.id ?? '__new__'
  );
  const [newGroupName, setNewGroupName] = useState('');

  // Quick save-to-group picker on existing courses
  const [exportingCourseId, setExportingCourseId] = useState<string | null>(null);
  const [exportTargetOption, setExportTargetOption] = useState<string>('__new__');
  const [exportSuccessCourseId, setExportSuccessCourseId] = useState<string | null>(
    null
  );

  const flashcardGroupOptions = useMemo<GalaxySelectOption[]>(
    () => [
      {
        value: '__new__',
        label: '+ Créer un nouveau groupe',
        subtitle: 'Utilise le titre du cours ou un nom personnalisé',
        icon: (
          <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 flex items-center justify-center shrink-0">
            <FolderPlus className="w-3.5 h-3.5" />
          </span>
        ),
      },
      ...state.flashcardGroups.map((grp) => {
        const theme = getGroupColorTheme(grp.colorId);
        return {
          value: grp.id,
          label: grp.name,
          subtitle: 'Groupe de Flashcards existant',
          icon: (
            <span
              className={`w-6 h-6 rounded-lg border border-slate-950 flex items-center justify-center shrink-0 ${theme.iconBgClass}`}
            >
              {renderGroupIcon(grp.iconId, 'w-3.5 h-3.5')}
            </span>
          ),
        };
      }),
    ],
    [state.flashcardGroups]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportNotice(null);
    if (!courseTitle.trim()) {
      setCourseTitle(file.name.replace(/\.[^.]+$/, ''));
    }

    try {
      const extracted = await extractTextFromCourseFile(file);
      if (extracted.trim().length > 0) {
        setCourseText((prev) => (prev ? `${prev}\n${extracted}` : extracted));
        setImportNotice(
          `Document « ${file.name} » importé ! Choisis le groupe de Flashcards ci-dessous puis enregistre.`
        );
      } else {
        setImportNotice(
          `Document « ${file.name} » détecté (format scanné ou protégé). Colle les points clés ou utilise le scan photo.`
        );
      }
    } catch {
      setImportNotice(
        `Impossible de lire automatiquement « ${file.name} ». Tu peux coller le texte du cours directement ci-dessous.`
      );
    }
  };

  const handleCameraScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportNotice(null);
    if (!courseTitle.trim()) {
      setCourseTitle(`Scan cours — ${file.name.replace(/\.[^.]+$/, '')}`);
    }
    try {
      const safe = await loadSecureImageFromFile(file);
      const preview = await renderCroppedImage({
        sourceDataUrl: safe.dataUrl,
        outWidth: 640,
        outHeight: 360,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        maxChars: 45000,
      });
      setScanPreview(preview);
      if (!courseText.trim()) {
        setCourseText(
          'Point clé 1 : Résume ici la définition principale vue sur ta photo.\nPoint clé 2 : Note la formule ou la date à retenir.'
        );
      }
    } catch (err) {
      setImportNotice(
        err instanceof Error
          ? err.message
          : 'Impossible de charger cette photo.'
      );
    }
  };

  const handleCourseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    if (!courseTitle.trim() || !courseText.trim()) return;

    const existingValid = state.flashcardGroups.some(
      (g) => g.id === selectedGroupOption
    );
    const targetGroup: CourseTargetGroup = existingValid
      ? { mode: 'existing', groupId: selectedGroupOption }
      : {
          mode: 'new',
          groupName: newGroupName.trim() || courseTitle.trim(),
        };

    onImportCourse(
      courseTitle.trim(),
      courseFolder.trim() || 'Général',
      courseSubject,
      courseText.trim(),
      targetGroup,
      scanPreview
    );
    setCourseTitle('');
    setCourseText('');
    setNewGroupName('');
    setScanPreview(undefined);
    setImportNotice(
      'Cours enregistré et flashcards ajoutées dans le groupe sélectionné !'
    );
  };

  const handleLaunchCourseQuiz = (course: ImportedCourse) => {
    const questions = buildQuizQuestionsFromCourse(course);
    if (questions.length === 0) return;
    onLaunchQuiz({
      title: `Quiz · ${course.title}`,
      subjectId: course.subjectId,
      chapterId: 'express',
      questions,
      durationSeconds: Math.max(120, questions.length * 40),
      modeLabel: 'Cours importé',
    });
  };

  const folders = useMemo(() => {
    const set = new Set(state.importedCourses.map((c) => c.folder || 'Général'));
    return ['all', ...Array.from(set)];
  }, [state.importedCourses]);

  const visibleCourses =
    folderFilter === 'all'
      ? state.importedCourses
      : state.importedCourses.filter((c) => (c.folder || 'Général') === folderFilter);

  const unresolvedErrors = state.wrongQuestions.filter((w) => !w.resolved);

  const tabs: { id: CoursesSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'courses', label: 'Cours, Scan & Import', icon: <Camera className="w-4 h-4" /> },
    {
      id: 'errors',
      label: `Erreurs (${unresolvedErrors.length})`,
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    { id: 'stats', label: 'Statistiques', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
          Import PDF, Word, texte & scan photo · 100 % gratuit
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Mes cours & Entraînement
        </h1>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#101232] border border-slate-300 dark:border-[#282D6B]">
        {tabs.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-[#191D4F]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* COURS, IMPORT PDF/WORD/TEXTE & SCAN APPAREIL PHOTO */}
      {activeSubTab === 'courses' && (
        isGuest ? (
          <GuestNoticeCard
            title="Mes cours réservés aux comptes connectés"
            description="Connecte-toi gratuitement pour importer tes fiches PDF, Word ou photos et les transformer en flashcards et quiz synchronisés."
            onConnect={onOpenConnectPrompt}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleCourseSubmit}
            className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <FilePlus2 className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Scanner ou importer un cours
              </h2>
            </div>

            {importNotice && (
              <div className="p-3 rounded-xl bg-[#EFE2BC]/60 dark:bg-[#191D4D] border border-slate-950/30 dark:border-amber-400/50 text-xs font-semibold text-slate-900 dark:text-amber-100">
                {importNotice}
              </div>
            )}

            {/* Quick scan & doc import (PDF, Word, Text) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="pop-btn flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#EFE2BC] hover:bg-[#F5EBD0] text-slate-950 text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer">
                <Camera className="w-4 h-4 shrink-0" />
                <span>Scanner (photo)</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleCameraScan}
                  className="hidden"
                />
              </label>

              <label className="pop-btn flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] hover:bg-slate-200 dark:hover:bg-[#232763] text-slate-800 dark:text-slate-100 text-xs font-bold border border-slate-300 dark:border-[#32377A] cursor-pointer">
                <Upload className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Importer (PDF / Word / Texte)</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {scanPreview && (
              <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-[#343982]">
                <img
                  src={scanPreview}
                  alt="Aperçu du cours scanné"
                  className="w-full max-h-40 object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Titre du cours
                </label>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Ex: Volcans et séismes"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Dossier
                </label>
                <input
                  type="text"
                  value={courseFolder}
                  onChange={(e) => setCourseFolder(e.target.value)}
                  placeholder="Ex: Contrôle à venir"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <GalaxySelect
              label="Matière"
              value={courseSubject}
              onChange={(val) => setCourseSubject(val as SubjectId)}
              options={PLANET_SUBJECTS.map((s) => ({
                value: s.id,
                label: s.name,
                subtitle: s.subtitle,
                subjectId: s.id,
              }))}
              searchable={false}
            />

            {/* Target Flashcard Group selector */}
            <div className="space-y-2">
              <GalaxySelect
                label="Groupe de Flashcards où enregistrer les cartes"
                value={selectedGroupOption}
                onChange={setSelectedGroupOption}
                options={flashcardGroupOptions}
                searchable={state.flashcardGroups.length > 4}
                searchPlaceholder="Chercher un groupe..."
              />

              {selectedGroupOption === '__new__' && (
                <input
                  type="text"
                  maxLength={60}
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Nom du nouveau groupe (sinon : titre du cours)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-semibold text-slate-900 dark:text-white"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Texte ou notes du cours (une notion par ligne)
              </label>
              <textarea
                rows={4}
                required
                value={courseText}
                onChange={(e) => setCourseText(e.target.value)}
                placeholder={'Volcan effusif : lave fluide et coulées calmes.\nVolcan explosif : magma visqueux et nuées ardentes.'}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="pop-btn w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enregistrer et générer les Flashcards</span>
            </button>
          </form>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-indigo-400" />
                <span>Mes cours organisés ({visibleCourses.length})</span>
              </h2>
              {folders.length > 1 && (
                <div className="w-full sm:w-56">
                  <GalaxySelect
                    ariaLabel="Filtrer par dossier"
                    value={folderFilter}
                    onChange={setFolderFilter}
                    compact
                    searchable={folders.length > 5}
                    options={folders.map((f) => ({
                      value: f,
                      label: f === 'all' ? 'Tous les dossiers' : f,
                      count:
                        f === 'all'
                          ? state.importedCourses.length
                          : state.importedCourses.filter((c) => (c.folder || 'Général') === f)
                              .length,
                    }))}
                  />
                </div>
              )}
            </div>

            {visibleCourses.length === 0 ? (
              <div className="rounded-2xl p-6 border border-dashed border-slate-300 dark:border-[#343980] bg-white/60 dark:bg-[#101232] text-sm text-slate-600 dark:text-slate-400">
                Scanne une page avec ton appareil photo, importe un document PDF/Word/texte ou colle tes notes pour générer tes quiz et tes flashcards.
              </div>
            ) : (
              visibleCourses.map((course) => {
                const subj = getSubjectById(course.subjectId);
                return (
                  <div
                    key={course.id}
                    className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PlanetIcon subjectId={subj.id} size={36} />
                        <div>
                          <p className="text-xs font-bold text-indigo-600 dark:text-amber-300">
                            {course.folder || 'Général'} · {subj.name} ·{' '}
                            {course.generatedCards.length} notions
                          </p>
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {course.title}
                          </h3>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteCourse(course.id)}
                        aria-label="Supprimer le cours"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {course.imagePreview && (
                      <img
                        src={course.imagePreview}
                        alt={course.title}
                        className="w-full max-h-28 object-cover rounded-lg border border-slate-200 dark:border-[#292E6B]"
                      />
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {course.content}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLaunchCourseQuiz(course)}
                        className="pop-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Quiz sur ce cours</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenCourseInFlashcards(course)}
                        className="pop-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EFE2BC] hover:bg-[#F6EBD0] text-slate-950 text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Réviser en Flashcards</span>
                      </button>

                      {course.generatedCards.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (exportingCourseId === course.id) {
                              setExportingCourseId(null);
                            } else {
                              setExportingCourseId(course.id);
                              setExportTargetOption(
                                state.flashcardGroups[0]?.id ?? '__new__'
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#191D4D] text-slate-900 dark:text-amber-300 text-xs font-bold border border-slate-300 dark:border-[#3A4096] cursor-pointer"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          <span>Enregistrer dans un groupe</span>
                        </button>
                      )}
                    </div>

                    {exportingCourseId === course.id && (
                      <div className="p-3 rounded-xl bg-[#FFF8E7] dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-amber-400 space-y-2.5">
                        <GalaxySelect
                          label="Dans quel groupe enregistrer ces Flashcards ?"
                          value={exportTargetOption}
                          onChange={setExportTargetOption}
                          options={flashcardGroupOptions}
                          compact
                          searchable={state.flashcardGroups.length > 4}
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setExportingCourseId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const existingValid = state.flashcardGroups.some(
                                (g) => g.id === exportTargetOption
                              );
                              onSaveCourseCardsToGroup(
                                course,
                                existingValid
                                  ? { mode: 'existing', groupId: exportTargetOption }
                                  : { mode: 'new', groupName: course.title }
                              );
                              setExportingCourseId(null);
                              setExportSuccessCourseId(course.id);
                            }}
                            className="pop-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Enregistrer ({course.generatedCards.length} cartes)</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {exportSuccessCourseId === course.id && (
                      <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        <span>Flashcards ajoutées au groupe choisi !</span>
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
        )
      )}

      {/* RÉVISION DES ERREURS */}
      {activeSubTab === 'errors' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Carnet d’erreurs à corriger ({unresolvedErrors.length})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Chaque mauvaise réponse est enregistrée ici avec son explication.
              </p>
            </div>

            {unresolvedErrors.length > 0 && (
              <button
                type="button"
                onClick={onLaunchWrongQuestionsQuiz}
                className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Lancer un quiz anti-erreurs</span>
              </button>
            )}
          </div>

          {unresolvedErrors.length === 0 ? (
            <div className="rounded-2xl p-6 text-center bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] text-sm text-slate-600 dark:text-slate-400">
              Aucune erreur en attente ! Fais un quiz pour tester tes connaissances.
            </div>
          ) : (
            <div className="space-y-3">
              {unresolvedErrors.map((err) => (
                <div
                  key={err.id}
                  className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-rose-600 dark:text-rose-300">
                        {err.subjectLabel} · {err.chapterTitle}
                      </p>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {err.question}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onMarkErrorResolved(err.id)}
                      className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold border border-slate-950 cursor-pointer shrink-0"
                    >
                      Compris ✓
                    </button>
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                    Bonne réponse : {err.options[err.correctIndex]}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {err.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STATISTIQUES PERSONNELLES */}
      {activeSubTab === 'stats' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Missions terminées</p>
              <p className="text-2xl font-extrabold font-mono-num text-slate-900 dark:text-white mt-1">
                {state.missionHistory.length}
              </p>
            </div>
            <div className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Flashcards maîtrisées</p>
              <p className="text-2xl font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400 mt-1">
                {state.masteredFlashcardIds.length}
              </p>
            </div>
            <div className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B]">
              <p className="text-xs text-slate-500 dark:text-slate-400">Cours importés</p>
              <p className="text-2xl font-extrabold font-mono-num text-indigo-600 dark:text-indigo-300 mt-1">
                {state.importedCourses.length}
              </p>
            </div>
            <div className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B]">
              <p className="text-xs text-slate-500 dark:text-slate-400">XP cumulés</p>
              <p className="text-2xl font-extrabold font-mono-num text-amber-600 dark:text-amber-400 mt-1">
                {state.profile.xp} XP
              </p>
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-500" />
              <span>Progression par matière</span>
            </h2>
            <div className="space-y-3">
              {PLANET_SUBJECTS.map((subj) => {
                const st = getSubjectStats(state, subj.id);
                const pct = st.averagePercent ?? 0;
                return (
                  <div key={subj.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-900 dark:text-white">{subj.name}</span>
                      <span className="font-mono-num text-slate-600 dark:text-slate-300">
                        {st.missionsCount} mission(s) · {st.averagePercent !== null ? `${pct}%` : '—'}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#1B1F52] overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
