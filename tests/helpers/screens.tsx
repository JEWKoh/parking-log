/**
 * Screen contract used by the screen tests.
 *
 * Triggers: buttons with accessibilityLabel "Building", "Zone" or "Level" while empty, and
 * "Building, <value>", "Zone, <value>", "Level, <value>" once chosen.
 * Lists: testIDs "building-list", "zone-list", "level-list" hold the rows; rows use the testIDs
 * "building-row", "zone-row" and "level-option". The building list holds an input labelled
 * "Filter buildings", "Edit <name>" buttons and, last of all, the "Delete all my data" button.
 * Fields: inputs labelled "Lot number" and "Level on the sign"; a "level-suffix" group of radios
 * "None", "A", "B"; a "level-lot-row" container; buttons "Previous day", "Next day", "Save",
 * "Delete", "Close", "Add parking". Validation messages have the alert role.
 */
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { ServicesProvider, type AppServices } from '@/shared/services';

export async function renderScreen(ui: ReactElement, services: AppServices) {
  return render(<ServicesProvider services={services}>{ui}</ServicesProvider>);
}

export async function press(element: Parameters<typeof fireEvent.press>[0]): Promise<void> {
  await fireEvent.press(element);
}

export async function pressButton(name: string | RegExp): Promise<void> {
  await fireEvent.press(await screen.findByRole('button', { name }));
}

export async function openBuildingList() {
  await pressButton(/^Building/);
  return screen.findByTestId('building-list');
}

export async function chooseBuilding(name: string): Promise<void> {
  const list = await openBuildingList();
  await fireEvent.press(within(list).getByText(name));
  await waitFor(() => expect(screen.queryByTestId('building-list')).toBeNull());
}

export async function chooseZone(name: string): Promise<void> {
  await pressButton(/^Zone/);
  const list = await screen.findByTestId('zone-list');
  await fireEvent.press(within(list).getByText(name));
  await waitFor(() => expect(screen.queryByTestId('zone-list')).toBeNull());
}

export async function chooseLevel(label: string): Promise<void> {
  await pressButton(/^Level/);
  const list = await screen.findByTestId('level-list');
  // Option rows only: the group headings "Open air" and "Other" use the same words.
  await fireEvent.press(within(list).getAllByLabelText(label)[0]!);
  await waitFor(() => expect(screen.queryByTestId('level-list')).toBeNull());
}

export async function typeLot(text: string): Promise<void> {
  await fireEvent.changeText(await screen.findByLabelText('Lot number'), text);
}

export async function waitForForm(): Promise<void> {
  await screen.findByLabelText('Lot number');
}

export function lotValue(): unknown {
  return screen.getByLabelText('Lot number').props.value;
}
