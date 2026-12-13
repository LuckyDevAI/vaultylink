export const TERMS_VERSION = '2.0';
export const NO_REFUND_IT = 'La cancellazione volontaria dell’account è immediata e irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, dell’abbonamento in corso, fatti salvi i diritti inderogabili del consumatore e le regole dello store.';
export const NO_REFUND_EN = 'Voluntary account deletion is immediate and irreversible and does NOT entitle you to any full or partial refund of the current subscription, subject to mandatory consumer rights and store rules.';
export const OMNI_REPLAY_EVENT = 'omni:replay-tutorial';
export const BIOMETRIC_GATE_KEY = 'vl_omni_biometric_gate';

export function validPassword(value: string) {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}
