import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

export async function checkMobileScreen(page: Page, locale: 'en' | 'es', screen: string) {
  await test.step(screen + ' accessibility (' + locale + ')', async () => {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expect.soft(page.locator('html'), screen).toHaveAttribute('lang', locale, {timeout: 1000});
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect.soft(violations.map(v => ({rule: v.id, targets: v.nodes.map(n => n.target)})), screen).toEqual([]);

    const smallTargets = await page.locator('a[href], button, summary, input, select').evaluateAll(elements =>
      elements.filter(el => el.checkVisibility() && !el.matches(':disabled, [type="hidden"]')).flatMap(el => {
        // Tapping the enclosing label also activates its checkbox or radio.
        const target = el.matches('[type="checkbox"], [type="radio"]') ? el.closest('label') ?? el : el;
        const {width, height} = target.getBoundingClientRect();
        if (width >= 44 && height >= 44) return [];
        const label = el.getAttribute('name') || el.textContent?.trim();
        return [label + ' (' + width.toFixed(2) + '×' + height.toFixed(2) + ')'];
      }));
    expect.soft(smallTargets, screen + ' touch targets').toEqual([]);
    const width = page.viewportSize()!.width;
    const scrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(await scrollWidth(), screen + ' reflow').toBeLessThanOrEqual(width);
    const enlarged = await page.addStyleTag({content: 'html { font-size: 200% !important; }'});
    try {
      expect.soft(await scrollWidth(), screen + ' reflow at double text size').toBeLessThanOrEqual(width);
    } finally {
      await enlarged.evaluate(style => style.parentNode?.removeChild(style));
    }
  });
}
