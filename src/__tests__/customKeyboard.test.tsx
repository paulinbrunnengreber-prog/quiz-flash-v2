import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  CustomKeyboard,
  shouldUseCustomKeyboard,
} from '../components/CustomKeyboard';

describe('CustomKeyboard', () => {
  it('never enables custom keyboard for email, password, auth, or long-text inputs', () => {
    expect(shouldUseCustomKeyboard('email', 'quizflash')).toBe(false);
    expect(shouldUseCustomKeyboard('password', 'quizflash')).toBe(false);
    expect(shouldUseCustomKeyboard('auth', 'quizflash')).toBe(false);
    expect(shouldUseCustomKeyboard('long-text', 'quizflash')).toBe(false);
    expect(shouldUseCustomKeyboard('quiz-answer', 'quizflash')).toBe(true);
    expect(shouldUseCustomKeyboard('flashcard-answer', 'quizflash')).toBe(true);
    expect(shouldUseCustomKeyboard('flashcard-answer', 'native')).toBe(false);
  });

  it('inserts math symbols and toggles back to native keyboard', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onTogglePreference = vi.fn();

    render(
      <CustomKeyboard
        mode="maths"
        onChangeMode={vi.fn()}
        value="2"
        onChange={onChange}
        onSubmit={onSubmit}
        preference="quizflash"
        onTogglePreference={onTogglePreference}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Touche π' }));
    expect(onChange).toHaveBeenCalledWith('2π');

    fireEvent.click(screen.getByRole('button', { name: /Clavier téléphone/i }));
    expect(onTogglePreference).toHaveBeenCalledWith('native');
  });
});
