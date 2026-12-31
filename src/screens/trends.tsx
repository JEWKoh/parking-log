import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useTrendsOverview, useUsualLevels } from '@/features/trends';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { ScreenContainer } from '@/shared/components/screen-container';
import { RANGE_DAYS } from '@/shared/constants';
import { space } from '@/shared/theme';

import { Figures, RangeSwitch, TopBuildings, UsualCards, WeekChart } from './trends-parts';

const DAYS_PER_WEEK = 7;

/** The Trends tab: the range switch, figures, week bars, most used buildings and usual levels. */
export function TrendsScreen() {
  const [days, setDays] = useState(RANGE_DAYS[0] ?? 28);
  const overview = useTrendsOverview(days);
  const cards = useUsualLevels();
  const { reload: reloadOverview } = overview;
  const { reload: reloadCards } = cards;
  const focusedBefore = useRef(false);

  // The tab stays mounted, so a parking saved on the other tab shows when Trends is opened again.
  useFocusEffect(
    useCallback(() => {
      if (!focusedBefore.current) {
        focusedBefore.current = true;
        return;
      }
      reloadOverview();
      reloadCards();
    }, [reloadOverview, reloadCards]),
  );

  const failed = overview.state.status === 'error' || cards.state.status === 'error';
  const summary = overview.state.status === 'ready' && overview.state.data.days === days ? overview.state.data : null;
  const cardList = cards.state.status === 'ready' ? cards.state.data : null;

  return (
    <ScreenContainer edges={['left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: space.s4, gap: space.s5 }}>
        <RangeSwitch ranges={RANGE_DAYS} days={days} onChange={setDays} />
        {failed ? (
          <View style={{ gap: space.s3 }}>
            <View accessible accessibilityRole="alert">
              <AppText tone="error">Trends could not be loaded.</AppText>
            </View>
            <Button
              label="Try again"
              onPress={() => {
                overview.reload();
                cards.reload();
              }}
            />
          </View>
        ) : null}
        {!failed && (summary === null || cardList === null) ? (
          <View accessible accessibilityLiveRegion="polite">
            <AppText tone="textMuted">Loading trends</AppText>
          </View>
        ) : null}
        {!failed && summary !== null && summary.total === 0 ? (
          <AppText variant="heading">{`No parkings in the last ${days / DAYS_PER_WEEK} weeks.`}</AppText>
        ) : null}
        {!failed && summary !== null && summary.total > 0 ? (
          <>
            <Figures total={summary.total} buildingCount={summary.buildingCount} />
            <WeekChart weeks={summary.weeks} />
            <TopBuildings rows={summary.topBuildings} />
          </>
        ) : null}
        {!failed && cardList !== null && cardList.length > 0 ? <UsualCards cards={cardList} /> : null}
      </ScrollView>
    </ScreenContainer>
  );
}
