import { useRef } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { describeLevel } from '@/features/parking';
import type { BuildingCard, BuildingCount, Trend, UsualLevel, WeekBar } from '@/features/trends';
import { AppText } from '@/shared/components/app-text';
import { CheckIcon, ChevronIcon, HomeIcon } from '@/shared/components/icons';
import { MAX_SCORE } from '@/shared/constants';
import { formatDisplayDate, formatShortDate } from '@/shared/date';
import { shape, space, usePalette } from '@/shared/theme';

const DAYS_PER_WEEK = 7;

function parkings(count: number): string {
  return count === 1 ? '1 parking' : `${count} parkings`;
}

/** "Green Zone, B2" or "Level 3A": the zone first, then the level as the list writes it. */
export function levelText(line: { zoneName: string | null; level: string }): string {
  const level = describeLevel(line.level);
  return line.zoneName === null ? level : `${line.zoneName}, ${level}`;
}

/** The 4 and 8 week radios, one per entry of RANGE_DAYS. */
export function RangeSwitch({ ranges, days, onChange }: { ranges: readonly number[]; days: number; onChange(days: number): void }) {
  const palette = usePalette();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 }}>
      {ranges.map((range) => {
        const label = `${range / DAYS_PER_WEEK} weeks`;
        const checked = range === days;
        return (
          <Pressable
            key={range}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked }}
            onPress={() => onChange(range)}
            style={{
              minHeight: shape.minTouch,
              minWidth: shape.minTouch,
              flexGrow: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.s2,
              paddingHorizontal: space.s4,
              borderRadius: shape.radius,
              borderWidth: shape.borderWidth,
              borderColor: checked ? palette.accent : palette.controlBorder,
              backgroundColor: checked ? palette.accent : palette.surface,
            }}
          >
            {checked ? <CheckIcon tone="onAccent" /> : null}
            <AppText variant="label" tone={checked ? 'onAccent' : 'text'}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flexGrow: 1, flexBasis: 140, gap: space.s1 }}>
      <AppText variant="title" tabular>
        {String(value)}
      </AppText>
      <AppText variant="caption" tone="textMuted">
        {label}
      </AppText>
    </View>
  );
}

export function Figures({ total, buildingCount }: { total: number; buildingCount: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s4 }}>
      <Figure label="Total parkings" value={total} />
      <Figure label="Different buildings" value={buildingCount} />
    </View>
  );
}

/** Up to this many bars the date fits on one line under its bar. */
const ONE_LINE_BARS = 4;

/**
 * One column per 7-day block, plain views. All bars fit the screen. Only large text makes it scroll
 * sideways, and then it opens at the newest week.
 */
export function WeekChart({ weeks }: { weeks: readonly WeekBar[] }) {
  const palette = usePalette();
  const { fontScale } = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const narrow = weeks.length > ONE_LINE_BARS;
  const largest = Math.max(1, ...weeks.map((week) => week.count));
  return (
    <ScrollView
      ref={scroller}
      horizontal
      testID="week-chart"
      onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
      contentContainerStyle={{ flexGrow: 1, gap: narrow ? space.s1 : space.s2 }}
    >
      {weeks.map((week) => (
        <View
          key={week.start}
          testID="week-bar"
          accessible
          accessibilityLabel={`Week from ${formatDisplayDate(week.start)}, ${parkings(week.count)}`}
          style={{ flex: 1, minWidth: narrow ? shape.barNarrowWidth * fontScale : shape.minTouch, alignItems: 'center', justifyContent: 'flex-end', gap: space.s1 }}
        >
          <AppText variant="label" tabular>
            {String(week.count)}
          </AppText>
          <View
            testID="week-bar-fill"
            style={{
              width: '70%',
              height: Math.max(shape.barMinHeight, (week.count / largest) * shape.barMaxHeight),
              borderTopLeftRadius: shape.radiusSmall,
              borderTopRightRadius: shape.radiusSmall,
              backgroundColor: week.count === 0 ? palette.divider : palette.accent,
            }}
          />
          {(narrow ? formatShortDate(week.start).split(' ') : [formatShortDate(week.start)]).map((part) => (
            <AppText key={part} variant="caption" tone="textMuted">
              {part}
            </AppText>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

export function TopBuildings({ rows }: { rows: readonly BuildingCount[] }) {
  const palette = usePalette();
  const largest = Math.max(1, ...rows.map((row) => row.count));
  return (
    <View style={{ gap: space.s3 }}>
      <AppText variant="heading" accessibilityRole="header">
        Most used buildings
      </AppText>
      {rows.map((row) => (
        <View
          key={row.buildingId}
          testID="top-building"
          accessible
          accessibilityLabel={`${row.name}, ${parkings(row.count)}${row.isHome ? ', Home' : ''}`}
          style={{ gap: space.s1 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s2 }}>
            {row.isHome ? <HomeIcon tone="accent" /> : null}
            <View style={{ flex: 1 }}>
              <AppText>{row.name}</AppText>
            </View>
            <AppText variant="label" tabular>
              {String(row.count)}
            </AppText>
          </View>
          <View style={{ height: shape.meterHeight, borderRadius: shape.meterHeight, backgroundColor: palette.divider }}>
            <View
              style={{
                width: `${(row.count / largest) * 100}%`,
                height: shape.meterHeight,
                borderRadius: shape.meterHeight,
                backgroundColor: palette.accent,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const TREND_WORD: Record<Trend, string> = { up: 'Up', down: 'Down', same: 'Same' };
const TREND_ARROW: Record<Trend, 'up' | 'down' | 'right'> = { up: 'up', down: 'down', same: 'right' };

function Dots({ count }: { count: number }) {
  const palette = usePalette();
  return (
    <View style={{ flexDirection: 'row', gap: space.s1 }}>
      {Array.from({ length: MAX_SCORE }, (_, index) =>
        index < count ? (
          <View
            key={index}
            testID="dot-on"
            style={{ width: shape.dot, height: shape.dot, borderRadius: shape.dot, backgroundColor: palette.dotOn }}
          />
        ) : (
          <View
            key={index}
            testID="dot-off"
            style={{
              width: shape.dot,
              height: shape.dot,
              borderRadius: shape.dot,
              borderWidth: shape.borderWidth,
              borderColor: palette.dotOff,
            }}
          />
        ),
      )}
    </View>
  );
}

function UsualLine({ line }: { line: UsualLevel }) {
  const text = levelText(line);
  const trend = line.trend === null ? '' : `, trend ${line.trend}`;
  return (
    <View
      testID="usual-line"
      accessible
      accessibilityLabel={`${text}, strength ${line.dots} of ${MAX_SCORE}${trend}`}
      style={{ minHeight: shape.minTouch, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: space.s3 }}
    >
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120 }}>
        <AppText>{text}</AppText>
      </View>
      <Dots count={line.dots} />
      <View style={{ minWidth: shape.trendWidth, flexDirection: 'row', alignItems: 'center', gap: space.s1 }}>
        {line.trend === null ? null : (
          <>
            <ChevronIcon direction={TREND_ARROW[line.trend]} tone="textMuted" />
            <AppText variant="label" tone="textMuted">
              {TREND_WORD[line.trend]}
            </AppText>
          </>
        )}
      </View>
    </View>
  );
}

export function UsualCards({ cards }: { cards: readonly BuildingCard[] }) {
  const palette = usePalette();
  return (
    <View style={{ gap: space.s3 }}>
      <AppText variant="heading" accessibilityRole="header">
        Where you usually park
      </AppText>
      {cards.map((card) => (
        <View
          key={card.buildingId}
          testID="usual-card"
          style={{ backgroundColor: palette.surface, borderRadius: shape.radius, padding: space.s3, gap: space.s1 }}
        >
          <AppText variant="label">{card.name}</AppText>
          {card.levels.map((line) => (
            <UsualLine key={`${line.zoneId ?? ''}|${line.level}`} line={line} />
          ))}
        </View>
      ))}
    </View>
  );
}
