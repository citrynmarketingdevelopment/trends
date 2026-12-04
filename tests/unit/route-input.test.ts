import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { assignmentInput, presetInput } from '../../src/server/commands/route-input';

function form() {
  const data = new FormData();
  data.set('presetId', randomUUID()); data.set('commandKey', randomUUID());
  data.set('presetVersion', '0'); data.set('name', '  Refinish  ');
  return data;
}
it('retains the exact order of repeated departments', () => {
  const data = form();
  for (const id of ['paint', 'detail', 'paint']) data.append('department', id);
  expect(presetInput(data)).toMatchObject({name: 'Refinish', departmentIds: ['paint', 'detail', 'paint']});
});
it('requires a name and a nonempty ordered route', () => {
  const data = form();
  expect(presetInput(data)).toBeNull();
  data.append('department', 'paint'); data.set('name', '  ');
  expect(presetInput(data)).toBeNull();
});
it('requires a published version and an explicit nonnegative order version', () => {
  const data = form();
  data.set('orderId', 'repair'); data.set('expectedVersion', '0');
  expect(assignmentInput(data)).toBeNull();
  data.set('presetVersion', '1');
  expect(assignmentInput(data)).toMatchObject({expectedVersion: 0, presetVersion: 1});
  data.delete('expectedVersion');
  expect(assignmentInput(data)).toBeNull();
});
