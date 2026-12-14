import React, { useState } from 'react';
import { Calculator, Delete, CornerDownLeft, Keyboard, Languages } from 'lucide-react';
import { KeyboardPreference } from '../types';

export type CustomKeyboardMode = 'maths' | 'langues';

export function shouldUseCustomKeyboard(
  fieldKind:
    | 'quiz-answer'
    | 'flashcard-answer'
    | 'auth'
    | 'email'
    | 'password'
    | 'long-text',
  preference: KeyboardPreference
): boolean {
  if (fieldKind !== 'quiz-answer' && fieldKind !== 'flashcard-answer') {
    return false;
  }
  return preference === 'quizflash';
}

interface CustomKeyboardProps {
  mode: CustomKeyboardMode;
  onChangeMode?: (mode: CustomKeyboardMode) => void;
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  preference: KeyboardPreference;
  onTogglePreference: (next: KeyboardPreference) => void;
  submitLabel?: string;
  disabled?: boolean;
}

const MATH_ROWS: string[][] = [
  ['7', '8', '9', '+', '-', '×', '÷'],
  ['4', '5', '6', '(', ')', '/', '='],
  ['1', '2', '3', '^', '²', '√', 'x'],
  ['0', ',', '.', '%', 'π', '␣'],
];

const LANG_ACCENT_ROW = [
  'é',
  'è',
  'ê',
  'ë',
  'à',
  'â',
  'ç',
  'ù',
  'û',
  'î',
  'ï',
  'ô',
  'œ',
  'ñ',
  '¿',
  '¡',
  'ä',
  'ö',
  'ü',
  'ß',
];

const LANG_ALPHA_ROWS: string[][] = [
  ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
  ['w', 'x', 'c', 'v', 'b', 'n', "'", '-', '␣'],
];

export const CustomKeyboard: React.FC<CustomKeyboardProps> = ({
  mode,
  onChangeMode,
  value,
  onChange,
  onSubmit,
  preference,
  onTogglePreference,
  submitLabel = 'Valider',
  disabled = false,
}) => {
  const [uppercase, setUppercase] = useState(false);

  const appendChar = (token: string) => {
    if (disabled) return;
    if (token === '␣') {
      onChange(`${value} `);
      return;
    }
    const char =
      mode === 'langues' && uppercase && /^[a-zà-öø-ÿœ]$/.test(token)
        ? token.toUpperCase()
        : token;
    onChange(`${value}${char}`);
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  if (preference === 'native') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Clavier du téléphone actif
        </span>
        <button
          type="button"
          onClick={() => onTogglePreference('quizflash')}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-[#191D4D] text-indigo-700 dark:text-amber-300 text-xs font-extrabold border border-indigo-300 dark:border-[#3A4096] cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>Activer le clavier QuizFlash</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="quizflash-custom-keyboard"
      className="rounded-2xl p-2.5 sm:p-3 bg-[#EFE2BC]/85 dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-[#363C8A] shadow-[0_4px_0_#09091a] space-y-2 select-none"
    >
      {/* Top Toolbar: Mode Switch + Native Keyboard Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {onChangeMode ? (
            <>
              <button
                type="button"
                onClick={() => onChangeMode('maths')}
                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  mode === 'maths'
                    ? 'bg-amber-400 text-slate-950 border-slate-950'
                    : 'bg-white dark:bg-[#161945] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2F3478]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Maths</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('langues')}
                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  mode === 'langues'
                    ? 'bg-amber-400 text-slate-950 border-slate-950'
                    : 'bg-white dark:bg-[#161945] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#2F3478]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>Langues</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 px-1">
              {mode === 'maths' ? (
                <>
                  <Calculator className="w-3.5 h-3.5" /> Clavier Maths
                </>
              ) : (
                <>
                  <Languages className="w-3.5 h-3.5" /> Clavier Langues
                </>
              )}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onTogglePreference('native')}
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl bg-white dark:bg-[#191D4D] text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-950/20 dark:border-[#3D449E] cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>Clavier téléphone</span>
        </button>
      </div>

      {mode === 'maths' ? (
        <div className="space-y-1.5">
          {MATH_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-7 gap-1">
              {row.map((key) => (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => appendChar(key)}
                  aria-label={key === '␣' ? 'Espace' : `Touche ${key}`}
                  className="min-h-[44px] rounded-xl bg-white dark:bg-[#181B4B] hover:bg-amber-100 dark:hover:bg-[#23276B] active:translate-y-0.5 text-slate-950 dark:text-white font-mono-num font-extrabold text-sm border border-slate-950/25 dark:border-[#373E8F] shadow-[0_2px_0_rgba(9,9,26,0.35)] cursor-pointer flex items-center justify-center"
                >
                  {key === '␣' ? 'Espace' : key}
                </button>
              ))}
              {rowIdx === MATH_ROWS.length - 1 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleBackspace}
                  aria-label="Effacer"
                  className="min-h-[44px] rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 font-extrabold text-xs border border-rose-300 dark:border-rose-700 shadow-[0_2px_0_rgba(9,9,26,0.25)] cursor-pointer flex items-center justify-center"
                >
                  <Delete className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* Quick Accents & Special Characters Bar */}
          <div className="flex flex-wrap gap-1">
            {LANG_ACCENT_ROW.map((ch) => {
              const display =
                uppercase && /^[a-zà-öø-ÿœ]$/.test(ch) ? ch.toUpperCase() : ch;
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={disabled}
                  onClick={() => appendChar(ch)}
                  className="min-w-[34px] min-h-[38px] px-1.5 rounded-lg bg-amber-100 dark:bg-[#20245E] hover:bg-amber-200 dark:hover:bg-[#2B307A] text-slate-950 dark:text-amber-200 font-bold text-sm border border-slate-950/20 dark:border-[#3D449E] cursor-pointer flex items-center justify-center"
                >
                  {display}
                </button>
              );
            })}
          </div>

          {/* Letters */}
          {LANG_ALPHA_ROWS.map((row, idx) => (
            <div key={idx} className="flex items-center justify-center gap-1">
              {idx === 2 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setUppercase((u) => !u)}
                  aria-label="Majuscule"
                  className={`min-h-[42px] px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    uppercase
                      ? 'bg-amber-400 text-slate-950 border-slate-950'
                      : 'bg-slate-200 dark:bg-[#191D4D] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-[#343982]'
                  }`}
                >
                  MAJ
                </button>
              )}
              {row.map((key) => {
                const display =
                  uppercase && /^[a-z]$/.test(key) ? key.toUpperCase() : key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={disabled}
                    onClick={() => appendChar(key)}
                    aria-label={key === '␣' ? 'Espace' : `Touche ${display}`}
                    className={`min-h-[42px] ${
                      key === '␣' ? 'px-3.5' : 'flex-1 min-w-[28px]'
                    } rounded-xl bg-white dark:bg-[#181B4B] hover:bg-amber-100 dark:hover:bg-[#23276B] text-slate-950 dark:text-white font-bold text-sm border border-slate-950/20 dark:border-[#373E8F] shadow-[0_2px_0_rgba(9,9,26,0.25)] cursor-pointer flex items-center justify-center`}
                  >
                    {key === '␣' ? '␣' : display}
                  </button>
                );
              })}
              {idx === 2 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleBackspace}
                  aria-label="Effacer"
                  className="min-h-[42px] px-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 font-bold border border-rose-300 dark:border-rose-700 cursor-pointer flex items-center justify-center"
                >
                  <Delete className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={() => onChange('')}
          className="min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-[#161945] text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-950/20 dark:border-[#343982] disabled:opacity-45 cursor-pointer"
        >
          Vider
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onSubmit}
          className="pop-btn flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_2px_0_#09091a] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CornerDownLeft className="w-4 h-4" />
          <span>{submitLabel}</span>
        </button>
      </div>
    </div>
  );
};
