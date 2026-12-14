import { describe, expect, it } from 'vitest';
import { isGuestActionAllowed } from '../components/GuestNoticeCard';
import {
  GUEST_MAX_DEMO_FLASHCARDS,
  GUEST_MAX_DEMO_QUESTIONS,
} from '../utils/storage';

describe('Guest mode restrictions', () => {
  it('allows only read-only previews and limited demos in guest mode', () => {
    expect(GUEST_MAX_DEMO_QUESTIONS).toBe(5);
    expect(GUEST_MAX_DEMO_FLASHCARDS).toBe(4);

    expect(isGuestActionAllowed('demo_quiz', true)).toBe(true);
    expect(isGuestActionAllowed('demo_flashcards', true)).toBe(true);
    expect(isGuestActionAllowed('galaxy_preview', true)).toBe(true);
    expect(isGuestActionAllowed('info_pages', true)).toBe(true);

    expect(isGuestActionAllowed('customize_profile', true)).toBe(false);
    expect(isGuestActionAllowed('create_flashcard_group', true)).toBe(false);
    expect(isGuestActionAllowed('edit_flashcards', true)).toBe(false);
    expect(isGuestActionAllowed('galaxy_shop_or_custom', true)).toBe(false);
    expect(isGuestActionAllowed('friends_social', true)).toBe(false);
    expect(isGuestActionAllowed('import_course', true)).toBe(false);
    expect(isGuestActionAllowed('edit_planning', true)).toBe(false);
    expect(isGuestActionAllowed('cloud_save', true)).toBe(false);
  });

  it('unlocks all actions for signed-in users', () => {
    expect(isGuestActionAllowed('customize_profile', false)).toBe(true);
    expect(isGuestActionAllowed('edit_planning', false)).toBe(true);
    expect(isGuestActionAllowed('cloud_save', false)).toBe(true);
  });
});
