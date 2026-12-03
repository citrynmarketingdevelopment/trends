import { writeFile } from 'node:fs/promises';
import { test, expect, devices, type BrowserContext } from '@playwright/test';
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';

test('two staff phones confirm the same handoff', async ({ browser, baseURL }, info) => {
  const data = await fixture();
  const db = database();
  const people = [data.ava, data.sam, data.luz];
  const contexts: BrowserContext[] = [];
  try {
    for (let index = 0; index < people.length; index++) {
      contexts.push(await browser.newContext({
        ...devices['Pixel 7'], baseURL, viewport: { width: 375, height: 812 },
      }));
    }
    const pages = await Promise.all(contexts.map(context => context.newPage()));
    await Promise.all(pages.map(async (page, i) => {
      await page.goto('/');
      await page.getByText('Demo staff access').click();
      await page.getByLabel('One-time staff code').fill(await issueTrialCode(people[i]));
      await page.locator('details').getByRole('button',{name:'Sign in',exact:true}).click();
    }));
    const sources = pages.slice(0,2);
    await Promise.all(sources.map(page => page.locator('[data-visit="' + data.first + '"] summary').tap()));
    await Promise.all(sources.map(page => page.getByRole('button', { name: 'Confirm handoff' }).tap()));
    await Promise.all(sources.map(page => expect(page.locator('[data-notice]')).toBeVisible()));
    const outcomes = await Promise.all(sources.map(page => page.locator('[data-notice]').getAttribute('data-notice')));
    expect([...outcomes].sort()).toEqual(['applied', 'conflict']);
    const winningStaffId = people[outcomes.indexOf('applied')];
    const order = await db.repairOrder.findUniqueOrThrow({ where: { id: data.order } });
    const visits = await db.stageVisit.findMany({ where: { orderId: data.order }, orderBy: { position: 'asc' } });
    const events = await db.stageEvent.findMany({ where: { orderId: data.order }, include: { actor: true } });
    expect(order.version).toBe(1);
    expect(visits.map(visit => visit.state)).toEqual(['COMPLETED', 'QUEUED']);
    expect(events).toHaveLength(1);
    expect(events[0].actorId).toBe(winningStaffId);

    const eventId = events[0].id;
    await expect.poll(() => db.assignmentNotice.count({
      where: { eventId, publishedAt: { not: null } },
    }), { timeout: 15000 }).toBe(2);
    const recipients = await db.assignmentNotice.findMany({
      where: { eventId },
      select: { staffId: true, staff: { select: { name: true } } },
      orderBy: { staffId: 'asc' },
    });
    expect(recipients.map(row => row.staffId)).toEqual([data.luz, data.sam]);
    await pages[2].reload();
    await expect(pages[2].getByRole('heading',{name:'Detallado'})).toBeVisible();
    await expect(pages[2].getByText('Nueva llegada')).toBeVisible();
    await expect(pages[2].getByRole('button',{name:'Iniciar trabajo'})).toBeVisible();
    const proof = {
      revision: process.env.GITHUB_SHA,
      ro: order.number,
      results: outcomes,
      version: order.version,
      stages: visits.map(visit => visit.state),
      eventCount: events.length,
      actor: events[0].actor.name,
      publishedNotices: recipients.length,
      recipients: recipients.map(row => row.staff.name),
    };
    const proofPath = info.outputPath('handoff-proof.json');
    await writeFile(proofPath, JSON.stringify(proof, null, 2) + '\n');
    await info.attach('handoff-proof', { path: proofPath, contentType: 'application/json' });
    console.log(JSON.stringify(proof));
  } finally {
    try {
      await Promise.all(contexts.map(context => context.close()));
    } finally {
      await removeFixture(data.shopId);
      await db.$disconnect();
    }
  }
});
