import { expect, Page, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 568, mobile: true },
  { name: 'mobile-375', width: 375, height: 812, mobile: true },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
  { name: 'mobile-430', width: 430, height: 932, mobile: true },
  { name: 'tablet-768', width: 768, height: 1024, mobile: true },
  { name: 'desktop-1024', width: 1024, height: 768, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
];

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth + 1);
}

test.describe('QuizFlash V2 — E2E Mobile & Desktop Suite', () => {
  for (const vp of VIEWPORTS) {
    test(`layout, 4-destination nav & zero overflow at ${vp.name}`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      const navSelector = vp.mobile
        ? 'nav[aria-label="Navigation mobile"]'
        : 'nav[aria-label="Menu principal"]';
      const nav = page.locator(navSelector);
      await expect(nav).toBeVisible();

      const navButtons = nav.locator('button');
      await expect(navButtons).toHaveCount(4);
      await expect(nav).toContainText('Accueil');
      await expect(nav).toContainText('Réviser');
      await expect(nav).toContainText('Galaxie');
      await expect(nav).toContainText('Mon espace');

      if (vp.mobile) {
        const box = await navButtons.first().boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      await assertNoHorizontalOverflow(page);

      await nav.getByRole('button', { name: 'Réviser' }).click();
      await expect(page.getByText('Que veux-tu réviser ?')).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await nav.getByRole('button', { name: 'Galaxie' }).click();
      await assertNoHorizontalOverflow(page);

      await nav.getByRole('button', { name: 'Mon espace' }).click();
      await expect(page.getByText('Planning')).toBeVisible();
      await expect(page.getByText('Amis')).toBeVisible();
      await expect(page.getByText('Profil')).toBeVisible();
      await expect(page.getByText('Paramètres')).toBeVisible();
      await expect(page.getByText('Historique')).toBeVisible();
      await assertNoHorizontalOverflow(page);

      expect(errors).toEqual([]);
    });
  }

  test('loads real question bank catalog, handles HTTP 500 retry, and runs 5Q guest demo quiz', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
    });
    const page = await context.newPage();

    let failCatalog = true;
    await page.route('**/bank/catalog.json*', async (route) => {
      if (failCatalog) {
        await route.fulfill({ status: 500, body: 'Server Error' });
      } else {
        await route.continue();
      }
    });

    await page.goto('/');
    await page
      .locator('nav[aria-label="Navigation mobile"]')
      .getByRole('button', { name: 'Réviser' })
      .click();
    await expect(page.getByText('Que veux-tu réviser ?')).toBeVisible();
    await page.getByRole('button', { name: /Banque officielle/i }).click();

    const retryBtn = page.getByRole('button', { name: /Réessayer/i });
    await expect(retryBtn).toBeVisible({ timeout: 10000 });

    failCatalog = false;
    await retryBtn.click();

    await expect(page.getByText(/200\s*077/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('guest-notice-card').first()).toBeVisible();

    await page
      .getByRole('button', { name: /Démarrer le quiz/i })
      .first()
      .click();
    await expect(page.getByText(/Question 1\s*\/\s*5/i)).toBeVisible({
      timeout: 15000,
    });

    await context.close();
  });

  test('runs guest flashcard 4-card demo with 4 SRS ratings & CustomKeyboard', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page
      .locator('nav[aria-label="Navigation mobile"]')
      .getByRole('button', { name: 'Réviser' })
      .click();
    await page.getByRole('button', { name: /Flashcards/i }).first().click();

    await expect(page.getByTestId('guest-notice-card').first()).toBeVisible();

    await page
      .getByRole('button', { name: /Réviser maintenant|Réviser le programme/i })
      .click();

    await expect(page.getByText(/Carte 1 \/ 4/i)).toBeVisible();

    // Open typed answer mode & verify CustomKeyboard
    await page.getByRole('button', { name: /Réponse écrite/i }).click();
    const input = page.locator('#flashcard-typed-answer');
    await input.focus();
    await expect(page.getByTestId('quizflash-custom-keyboard')).toBeVisible();

    // Toggle to native phone keyboard
    await page.getByRole('button', { name: /Clavier téléphone$/i }).click();
    await expect(
      page.getByTestId('quizflash-custom-keyboard')
    ).not.toBeVisible();

    // Flip card and verify all 4 SRS buttons
    await page.getByRole('button', { name: /Voir la réponse/i }).click();
    await expect(page.getByRole('button', { name: /À revoir/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Difficile/i })).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Bien compris/i })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Maîtrisé/i })).toBeVisible();

    await page.getByRole('button', { name: /Bien compris/i }).click();
    await expect(page.getByText(/Carte 2 \/ 4/i)).toBeVisible();
  });

  test('enforces Guest Mode on Courses, Planning, Friends & Galaxy lightweight toggle', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const mobileNav = page.locator('nav[aria-label="Navigation mobile"]');

    // Mes cours guest notice
    await mobileNav.getByRole('button', { name: 'Réviser' }).click();
    await page.getByRole('button', { name: /Mes cours/i }).first().click();
    await expect(page.getByTestId('guest-notice-card').first()).toBeVisible();

    // Galaxie zoom + lightweight toggle
    await mobileNav.getByRole('button', { name: 'Galaxie' }).click();
    const lightBtn = page.getByRole('button', {
      name: /Mode léger|Mode graphique léger/i,
    });
    await expect(lightBtn).toBeVisible();
    await lightBtn.click();

    // Mon espace -> Planning & Amis guest notices
    await mobileNav.getByRole('button', { name: 'Mon espace' }).click();
    await page.getByRole('button', { name: /Planning/i }).first().click();
    await expect(page.getByTestId('guest-notice-card').first()).toBeVisible();

    await page
      .getByRole('button', { name: /Mon espace · Planning/i })
      .click();
    await page.getByRole('button', { name: /Amis/i }).first().click();
    await expect(page.getByTestId('guest-notice-card').first()).toBeVisible();
  });

  test('supports light/dark theme toggle, auth password eye toggle, and offline indicator', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Theme toggle
    const initialDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark')
    );
    await page
      .getByRole('button', {
        name: initialDark ? /Passer au thème clair/i : /Passer au thème sombre/i,
      })
      .click();
    const afterToggleDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark')
    );
    expect(afterToggleDark).toBe(!initialDark);

    // Auth modal password visibility toggle
    await page.getByRole('button', { name: /Connexion/i }).click();
    await expect(
      page.getByRole('button', { name: /Continuer avec Google/i })
    ).toBeVisible();
    const pwdInput = page.locator('input[type="password"]').first();
    await expect(pwdInput).toBeVisible();
    await page.getByRole('button', { name: /Afficher le mot de passe/i }).click();
    await expect(page.locator('input[type="text"]').last()).toBeVisible();
    await page.getByRole('button', { name: /Fermer/i }).click();

    // Offline resilience
    await context.setOffline(true);
    await expect(page.getByText(/Mode hors[\s-]ligne/i)).toBeVisible();
    await context.setOffline(false);
  });
});
