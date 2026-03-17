import frData from './assets/french-formated.json';
import enData from './assets/english-formated.json';
import type { ApiResponse, Locale } from './types';

const pickRandomWord = (words: string[]): string => {
  const randomIndex = Math.floor(Math.random() * words.length);
  return words[randomIndex] ?? '';
};

export const getWord = (locale: Locale): ApiResponse => {
  if (locale === 'fr-FR') {
    const word = pickRandomWord(frData);
    return word ? { word } : { error: 'French dictionary is empty' };
  }

  if (locale === 'en-GB' || !locale) {
    const word = pickRandomWord(enData);
    return word ? { word } : { error: 'English dictionary is empty' };
  }

  return { error: 'The locale you provided does not exist' };
};
