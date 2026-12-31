import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, SectionList, View } from 'react-native';

import { formatLevel, type ParkingListItem, type ParkingMonthGroup } from '@/features/parking';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { EmptyState } from '@/shared/components/empty-state';
import { ScreenContainer } from '@/shared/components/screen-container';
import { formatDisplayDate, formatMonthHeading } from '@/shared/date';
import { useServices } from '@/shared/services';
import { shape, space, usePalette } from '@/shared/theme';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; groups: ParkingMonthGroup[] };

function detailLine(item: ParkingListItem): string {
  const parts = [item.zoneName, formatLevel(item.level), `Lot ${item.lotNumber}`];
  return parts.filter((part): part is string => part !== null).join(', ');
}

export function ParkingListScreen() {
  const { parking } = useServices();
  const router = useRouter();
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    parking
      .listParkings()
      .then((groups) => setState({ status: 'ready', groups }))
      .catch(() => setState({ status: 'error' }));
  }, [parking]);

  useFocusEffect(load);

  const empty = state.status === 'ready' && state.groups.length === 0;

  return (
    <ScreenContainer edges={['top', 'left', 'right']}>
      <View style={{ flex: 1 }}>
        {state.status === 'loading' ? <Skeleton /> : null}
        {state.status === 'error' ? (
          <EmptyState message="Could not load your parkings.">
            <Button
              label="Try again"
              onPress={() => {
                setState({ status: 'loading' });
                load();
              }}
            />
          </EmptyState>
        ) : null}
        {empty ? <EmptyState message="No parking saved yet." /> : null}
        {state.status === 'ready' && !empty ? (
          <SectionList
            sections={state.groups.map((group) => ({ title: group.month, data: [...group.items] }))}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={{ paddingHorizontal: space.s4, paddingBottom: space.s4 }}
            renderSectionHeader={({ section }) => (
              <View style={{ paddingTop: space.s4, paddingBottom: space.s2 }}>
                <AppText variant="heading" accessibilityRole="header">
                  {formatMonthHeading(section.title)}
                </AppText>
              </View>
            )}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.buildingName}, ${detailLine(item)}, ${formatDisplayDate(item.parkedOn)}`}
                onPress={() => router.push({ pathname: '/parking/[id]', params: { id: item.id } })}
                style={({ pressed }) => ({
                  minHeight: shape.minTouch,
                  minWidth: shape.minTouch,
                  paddingVertical: space.s3,
                  gap: space.s1,
                  opacity: pressed ? 0.8 : 1,
                  borderBottomWidth: shape.borderWidth,
                  borderBottomColor: palette.divider,
                })}
              >
                <AppText variant="heading" numberOfLines={2}>
                  {item.buildingName}
                </AppText>
                <AppText>{detailLine(item)}</AppText>
                <AppText variant="caption" tone="textMuted">
                  {formatDisplayDate(item.parkedOn)}
                </AppText>
              </Pressable>
            )}
          />
        ) : null}
      </View>
      <View style={{ padding: space.s4 }}>
        <Button variant="primary" label="Add parking" onPress={() => router.push('/parking/new')} />
      </View>
    </ScreenContainer>
  );
}

/** Plain placeholder rows without motion. */
function Skeleton() {
  const palette = usePalette();
  return (
    <View accessibilityLabel="Loading" style={{ padding: space.s4, gap: space.s3 }}>
      {[0, 1, 2].map((key) => (
        <View
          key={key}
          style={{ height: shape.thumbnail, borderRadius: shape.radiusSmall, backgroundColor: palette.divider }}
        />
      ))}
    </View>
  );
}
