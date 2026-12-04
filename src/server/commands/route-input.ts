const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function version(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !/^(0|[1-9]\d*)$/.test(value)) return null;
  const n = Number(value);
  return n < 2147483647 ? n : null;
}

function presetReference(form: FormData) {
  const presetId = form.get('presetId'), commandKey = form.get('commandKey');
  const presetVersion = version(form.get('presetVersion'));
  if (typeof presetId !== 'string' || !uuid.test(presetId) || typeof commandKey !== 'string' ||
      !uuid.test(commandKey) || presetVersion === null) return null;
  return {presetId: presetId.toLowerCase(), commandKey: commandKey.toLowerCase(), presetVersion};
}

export function presetInput(form: FormData) {
  const ref = presetReference(form);
  const name = form.get('name');
  const departmentIds = form.getAll('department');
  if (!ref || typeof name !== 'string' || !name.trim() || name.trim().length > 120 ||
      !departmentIds.length || departmentIds.length > 100 ||
      !departmentIds.every((id): id is string => typeof id === 'string' && !!id.trim() && id.length <= 160)) return null;
  return {...ref, name: name.trim(), departmentIds};
}

export function assignmentInput(form: FormData) {
  const ref = presetReference(form);
  const orderId = form.get('orderId'), expectedVersion = version(form.get('expectedVersion'));
  if (!ref || ref.presetVersion < 1 || typeof orderId !== 'string' || !orderId.trim() ||
      orderId.length > 160 || expectedVersion === null) return null;
  return {...ref, orderId, expectedVersion};
}
