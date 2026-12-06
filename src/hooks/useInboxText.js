import { useTranslation } from './useTranslation';
import { inboxText, inboxDate } from '@/lib/inboxLocalization';
export function useInboxText() {
  const { language } = useTranslation();
  const it = value => inboxText(value, language);
  it.date = value => inboxDate(value, language);
  return it;
}
