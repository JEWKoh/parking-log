import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, SectionList, View } from 'react-native';

import { describeLevel, type ParkingListItem, type ParkingMonthGroup } from '@/features/parking';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { EmptyState } from '@/shared/components/empty-state';
import { ScreenContainer } from '@/shared/components/screen-container';
import { formatDisplayDate, formatMonthHeading } from '@/shared/date';
import { useServices } from '@/shared/services';
import { shape, space, usePalette } from '@/shared/theme';

/** How long the first list is shown before the photo and record clean-up starts. */
const CLEAN_UP_DELAY_MS = 250;

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; groups: ParkingMonthGroup[]; thumbnails: ReadonlyMap<string, string> };

function detailLine(item: ParkingListItem): string {
  const parts = [item.zoneName, describeLevel(item.level), `Lot ${item.lotNumber}`];
  return parts.filter((part): part is string => part !== null).join(', ');
}

export function ParkingListScreen() {
  const { parking, photos, expiry } = useServices();
  const router = useRouter();
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });
  const cleaned = useRef(false);

  const load = useCallback(() => {
    parking
      .listParkings()
      .then(async (groups) => {
        // A first photo whose file is gone (a restored database) shows no thumbnail and no error.
        const thumbnails = new Map<string, string>();
        for (const item of groups.flatMap((group) => group.items)) {
          if (item.firstPhoto !== null && (await photos.isAvailable(item.firstPhoto))) {
            thumbnails.set(item.id, photos.uriOf(item.firstPhoto));
          }
        }
        setState({ status: 'ready', groups, thumbnails });
      })
      .catch(() => setState({ status: 'error' }));
  }, [parking, photos]);

  useFocusEffect(load);

  // Photo and record clean-up run once per app start, after the first list is on screen, never before it.
  const shown = state.status !== 'loading';
  useEffect(() => {
    if (!shown || cleaned.current) return;
    // Give the first list a moment on screen (and the first touches priority), then clean up.
    const wait = setTimeout(() => {
      cleaned.current = true;
      // Each clean-up runs on its own: a failure is not shown and does not stop the other.
      const quietly = (work: () => Promise<{ expired: number }>) =>
        work().then(
          (result) => result.expired > 0,
          () => false,
        );
      void (async () => {
        const photosRemoved = await quietly(() => photos.cleanUp());
        const recordsRemoved = await quietly(() => expiry.cleanUp());
        if (photosRemoved || recordsRemoved) load();
      })();
    }, CLEAN_UP_DELAY_MS);
    return () => clearTimeout(wait);
  }, [shown, photos, expiry, load]);

  const empty = state.status === 'ready' && state.groups.length === 0;

  return (
    <ScreenContainer edges={['left', 'right']}>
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
            ListFooterComponent={
              <View style={{ paddingTop: space.s4, alignItems: 'center' }}>
                <AppText variant="caption" tone="textMuted">
                  Records are kept for 60 days.
                </AppText>
              </View>
            }
            contentContainerStyle={{ paddingHorizontal: space.s4, paddingBottom: space.s4 }}
            renderSectionHeader={({ section }) => (
              <View style={{ paddingTop: space.s4, paddingBottom: space.s2 }}>
                <AppText variant="heading" accessibilityRole="header">
                  {formatMonthHeading(section.title)}
                </AppText>
              </View>
            )}
            renderItem={({ item }) => {
              const thumbnail = state.thumbnails.get(item.id);
              return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.buildingName}, ${detailLine(item)}, ${formatDisplayDate(item.parkedOn)}`}
                onPress={() => router.push({ pathname: '/parking/[id]', params: { id: item.id } })}
                style={({ pressed }) => ({
                  minHeight: shape.minTouch,
                  minWidth: shape.minTouch,
                  paddingVertical: space.s3,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.s3,
                  opacity: pressed ? 0.8 : 1,
                  borderBottomWidth: shape.borderWidth,
                  borderBottomColor: palette.divider,
                })}
              >
                <View style={{ flex: 1, gap: space.s1 }}>
                  <AppText variant="heading" numberOfLines={2}>
                    {item.buildingName}
                  </AppText>
                  <AppText>{detailLine(item)}</AppText>
                  <AppText variant="caption" tone="textMuted">
                    {formatDisplayDate(item.parkedOn)}
                  </AppText>
                </View>
                {thumbnail ? <RowThumbnail uri={thumbnail} count={item.photoCount} /> : null}
              </Pressable>
              );
            }}
          />
        ) : null}
      </View>
      <View style={{ padding: space.s4 }}>
        <Button variant="primary" label="Add parking" onPress={() => router.push('/parking/new')} />
      </View>
    </ScreenContainer>
  );
}

/** The first photo of a row, with the number of photos on it when there is more than one. */
function RowThumbnail({ uri, count }: { uri: string; count: number }) {
  const palette = usePalette();
  return (
    <View
      testID="row-thumbnail"
      style={{
        width: shape.thumbnail,
        height: shape.thumbnail,
        borderRadius: shape.radiusSmall,
        overflow: 'hidden',
        backgroundColor: palette.divider,
      }}
    >
      <Image source={{ uri }} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      {count > 1 ? (
        <View
          accessible
          accessibilityLabel={`${count} photos`}
          style={{
            position: 'absolute',
            right: space.s1,
            bottom: space.s1,
            minWidth: space.s5,
            paddingHorizontal: space.s1,
            borderRadius: shape.radiusSmall,
            alignItems: 'center',
            backgroundColor: palette.surface,
          }}
        >
          <AppText variant="caption">{String(count)}</AppText>
        </View>
      ) : null}
    </View>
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
