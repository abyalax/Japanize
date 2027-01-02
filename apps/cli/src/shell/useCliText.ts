import { CLI_TEXT, detectLocale, systemLanguages } from '@japanize/i18n';
import { useContext } from 'react';
import { ServicesContext } from './services.js';

/** Teks CLI untuk bahasa yang dipilih; tanpa provider (mis. tes) jatuh ke bahasa sistem. */
export function useCliText() {
  const services = useContext(ServicesContext);
  return CLI_TEXT[services?.settings.locale ?? detectLocale(systemLanguages())];
}
