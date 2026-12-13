import { describe, expect, it } from 'vitest';
import { OMNI_LANGS, OMNI_T, RTL_LANGS } from '@/lib/omni-i18n';
import { NO_REFUND_EN, NO_REFUND_IT, validPassword } from '@/lib/omni';
import { canRevokeAdmin } from '@/lib/rolePolicy';

describe('OMNI languages', () => {
  it('provides 30 languages with the same complete required keys', () => {
    expect(OMNI_LANGS).toHaveLength(30);
    const required = Object.keys(OMNI_T.en);
    expect(required).toHaveLength(98);
    for (const lang of OMNI_LANGS) {
      expect(Object.keys(OMNI_T[lang]).sort()).toEqual([...required].sort());
      for (const key of required) expect(OMNI_T[lang][key].trim().length).toBeGreaterThan(0);
    }
  });
  it('enables RTL for Arabic, Urdu, Persian and Hebrew', () => {
    expect([...RTL_LANGS].sort()).toEqual(['ar', 'fa', 'he', 'ur']);
  });
});

describe('OMNI account and password rules', () => {
  it.each([
    ['abcd1', false], ['abcdefgh', false], ['12345678', false], ['abcd1234', true],
  ])('validates password %s as %s', (password, expected) => { expect(validPassword(password)).toBe(expected); });
  it('keeps the bilingual no-refund clause explicit', () => {
    expect(NO_REFUND_IT).toContain('NON dà diritto ad alcun rimborso');
    expect(NO_REFUND_EN).toContain('does NOT entitle you to any full or partial refund');
  });
  it('prevents removal of the last admin only', () => {
    expect(canRevokeAdmin(true, 1)).toBe(false);
    expect(canRevokeAdmin(true, 2)).toBe(true);
    expect(canRevokeAdmin(false, 1)).toBe(true);
  });
});
