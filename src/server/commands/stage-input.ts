export type StageInput = {
  orderId: string;
  visitId: string;
  expectedVersion: number;
  commandKey: string;
  action: 'START' | 'COMPLETE';
  officeClear: boolean;
};

export function parseStageInput(form: FormData): StageInput | null {
  const orderId = form.get('orderId');
  const visitId = form.get('visitId');
  const commandKey = form.get('commandKey');
  const version = form.get('expectedVersion');
  const action = form.get('action');
  if (typeof orderId !== 'string' || !orderId || orderId.length > 160 ||
      typeof visitId !== 'string' || !visitId || visitId.length > 160 ||
      typeof commandKey !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(commandKey) ||
      typeof version !== 'string' || !/^(0|[1-9]\d*)$/.test(version) || Number(version) >= 2147483647 ||
      (action !== 'START' && action !== 'COMPLETE')) return null;
  return { orderId, visitId, commandKey, expectedVersion: Number(version), action, officeClear: form.get('officeClear') === 'on' };
}
