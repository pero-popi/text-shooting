import { describe, expect, test } from 'vitest'
import { useLanguage } from '../test/setup-i18n'
import { t, uiLanguage } from './i18n'

describe('t', () => {
  test('gives the text in the display language', () => {
    expect(t('startGame')).toBe('ゲーム開始')
    expect(uiLanguage()).toBe('ja')
    useLanguage('en')
    expect(t('startGame')).toBe('Start game')
    expect(uiLanguage()).toBe('en')
  })

  test('falls back to the key when a text is missing', () => {
    // @ts-expect-error A key that does not exist
    expect(t('noSuchKey')).toBe('noSuchKey')
  })
})
