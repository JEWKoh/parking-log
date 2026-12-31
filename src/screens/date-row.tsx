import { View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { ChevronIcon } from '@/shared/components/icons';
import { FieldError } from '@/shared/components/text-field';
import { addDays, formatDisplayDate } from '@/shared/date';
import { space } from '@/shared/theme';

interface DateRowProps {
  date: string;
  today: string;
  onChange: (date: string) => void;
  error?: string | null;
  /** True when the screen announces the message itself. */
  silentError?: boolean;
}

/** The date with previous-day and next-day buttons. Next is disabled on today. */
export function DateRow({ date, today, onChange, error, silentError }: DateRowProps) {
  return (
    <View style={{ gap: space.s1 }}>
      <AppText variant="label" tone="textMuted">
        Date
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s2 }}>
        <Button
          variant="secondary"
          accessibilityLabel="Previous day"
          icon={<ChevronIcon direction="left" />}
          onPress={() => onChange(addDays(date, -1))}
        />
        <View style={{ flexGrow: 1, flexShrink: 1, alignItems: 'center' }}>
          <AppText variant="heading">{formatDisplayDate(date)}</AppText>
        </View>
        <Button
          variant="secondary"
          accessibilityLabel="Next day"
          icon={<ChevronIcon direction="right" />}
          disabled={date >= today}
          onPress={() => onChange(addDays(date, 1))}
        />
      </View>
      <FieldError message={error} silent={silentError} />
    </View>
  );
}
