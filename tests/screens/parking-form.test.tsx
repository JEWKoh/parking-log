import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  Alert,
  Dimensions,
  PixelRatio,
  StyleSheet,
  type AlertButton,
} from "react-native";

import NewParkingScreen from "@/app/parking/new";

import {
  createFakeApp,
  localDate,
  toServices,
  type TestApp,
} from "../helpers/app";
import { mockRouter, resetRouterMock } from "../helpers/router-mock";
import {
  chooseBuilding,
  chooseLevel,
  chooseZone,
  lotValue,
  openBuildingList,
  pressButton,
  renderScreen,
  typeLot,
  waitForForm,
} from "../helpers/screens";

jest.mock("expo-router", () => jest.requireActual("../helpers/router-mock"));

const BACKUP_TEXT = /backup/i;

function lastAlertButtons(spy: jest.SpyInstance): AlertButton[] {
  const call = spy.mock.calls.at(-1) as [
    string,
    string | undefined,
    AlertButton[] | undefined,
  ];
  return call[2] ?? [];
}

describe("add parking form", () => {
  let app: TestApp;
  let alertSpy: jest.SpyInstance;
  let deleteAll: jest.Mock<Promise<void>, []>;

  // The first render in a test file loads the React Native components and icons lazily. It took
  // about 3 s on a quiet machine and went past the 5 s test limit on a loaded CI runner. A warm-up
  // render pays that one-time cost here, so the first test measures only its own work.
  beforeAll(async () => {
    resetRouterMock();
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const warm = createFakeApp({ now: localDate(2026, 6, 15) });
    await warm.buildings.addBuilding("Warm Up");
    await renderScreen(
      <NewParkingScreen />,
      toServices(
        warm,
        jest.fn(() => Promise.resolve()),
      ),
    );
    await waitForForm();
    await chooseBuilding("Warm Up");
    await chooseLevel("B2");
    await pressButton("Save");
    await screen.findByTestId("lot-field");
    cleanup();
    jest.restoreAllMocks();
    resetRouterMock();
  }, 60000);

  beforeEach(async () => {
    resetRouterMock();
    alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    deleteAll = jest.fn(() => Promise.resolve());
    app = createFakeApp({ now: localDate(2026, 6, 15) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function seedBuildings() {
    const mall = await app.buildings.addBuilding("Mall One");
    const zone = await app.buildings.addZone(mall.id, "Green Zone");
    const harbour = await app.buildings.addBuilding("Harbour Tower");
    return { mall, zone, harbour };
  }

  async function renderForm() {
    await renderScreen(<NewParkingScreen />, toServices(app, deleteAll));
    await waitForForm();
  }

  it('T-UI-002: an empty lot shows "Enter the lot number" beside the field', async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Harbour Tower");
    await chooseLevel("B2");

    await pressButton("Save");

    const field = await screen.findByTestId("lot-field");
    expect(within(field).getByText("Enter the lot number")).toBeTruthy();
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it("T-UI-003: validation messages are announced as alerts", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Harbour Tower");
    await chooseLevel("B2");

    await pressButton("Save");

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.length).toBeGreaterThan(0);
    expect(within(alerts[0]!).getByText("Enter the lot number")).toBeTruthy();
  });

  it("T-UI-004: all buttons on the screens have a label and a minimum 48 dp target", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Mall One");
    await chooseLevel("3");

    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(4);
    for (const button of buttons) {
      const label =
        button.props.accessibilityLabel ?? button.props["aria-label"];
      expect(typeof label === "string" && label.length > 0).toBe(true);
      const style = StyleSheet.flatten(button.props.style) ?? {};
      expect(
        Math.max(Number(style.minHeight ?? 0), Number(style.height ?? 0)),
      ).toBeGreaterThanOrEqual(48);
      expect(
        Math.max(Number(style.minWidth ?? 0), Number(style.width ?? 0)),
      ).toBeGreaterThanOrEqual(48);
    }
  });

  it("T-DATE-006: previous and next buttons change the date by one day", async () => {
    await renderForm();
    expect(screen.getByText("Mon 15 Jun 2026")).toBeTruthy();

    await pressButton("Previous day");
    expect(screen.getByText("Sun 14 Jun 2026")).toBeTruthy();

    await pressButton("Next day");
    expect(screen.getByText("Mon 15 Jun 2026")).toBeTruthy();
  });

  it("T-DATE-007: the next-day button is disabled on today", async () => {
    await renderForm();
    expect(screen.getByRole("button", { name: "Next day" })).toBeDisabled();
    await pressButton("Previous day");
    expect(screen.getByRole("button", { name: "Next day" })).not.toBeDisabled();
  });

  it("T-PARK-013: changing the building clears zone, level and lot number", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Mall One");
    await chooseZone("Green Zone");
    await chooseLevel("B2");
    await typeLot("145");
    expect(screen.getByLabelText("Zone, Green Zone")).toBeTruthy();

    await chooseBuilding("Harbour Tower");

    expect(screen.getByLabelText("Building, Harbour Tower")).toBeTruthy();
    expect(screen.getByLabelText("Level")).toBeTruthy();
    expect(screen.queryByLabelText(/^Zone/)).toBeNull();
    expect(lotValue()).toBe("");
  });

  it("T-PARK-014: choosing the same building again keeps zone, level and lot number", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Mall One");
    await chooseZone("Green Zone");
    await chooseLevel("B2");
    await typeLot("145");

    await chooseBuilding("Mall One");

    expect(screen.getByLabelText("Zone, Green Zone")).toBeTruthy();
    expect(screen.getByLabelText("Level, B2")).toBeTruthy();
    expect(lotValue()).toBe("145");
  });

  it("T-PARK-018: a double tap on Save stores one record", async () => {
    await seedBuildings();
    const original = app.parking.createParking.bind(app.parking);
    const create = jest
      .spyOn(app.parking, "createParking")
      .mockImplementation(async (input) => {
        await new Promise((resolve) => setTimeout(resolve, 25));
        return original(input);
      });
    await renderForm();
    await chooseBuilding("Harbour Tower");
    await chooseLevel("B2");
    await typeLot("145");

    const save = screen.getByRole("button", { name: "Save" });
    await fireEvent.press(save);
    await fireEvent.press(save);

    await waitFor(async () =>
      expect(await app.parking.listParkings()).toHaveLength(1),
    );
    expect(create).toHaveBeenCalledTimes(1);
    const groups = await app.parking.listParkings();
    expect(groups[0]?.items).toHaveLength(1);
  });

  it("T-PARK-019: leaving with changes asks for confirmation", async () => {
    await renderForm();
    await typeLot("145");

    await pressButton("Close");

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(mockRouter.back).not.toHaveBeenCalled();
    const discard = lastAlertButtons(alertSpy).find(
      (b) => b.style === "destructive",
    );
    expect(discard).toBeDefined();
    await act(async () => {
      discard?.onPress?.();
    });
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it("T-PARK-020: leaving without changes does not ask", async () => {
    await renderForm();

    await pressButton("Close");

    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it("T-LEVEL-003: the dropdown shows the options in that order", async () => {
    const { mall } = await seedBuildings();
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: (await app.buildings.getBuilding(mall.id))!.zones[0]!.id,
      level: "2",
      lotNumber: "A1",
      parkedOn: "2026-06-10",
    });
    app.clock.advanceMinutes(5);
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: (await app.buildings.getBuilding(mall.id))!.zones[0]!.id,
      level: "B2",
      lotNumber: "A2",
      parkedOn: "2026-06-11",
    });
    await renderForm();
    await chooseBuilding("Mall One");

    await pressButton(/^Level/);
    const list = await screen.findByTestId("level-list");
    const labels = within(list)
      .getAllByTestId("level-option")
      .map((option) => within(option).getAllByText(/./)[0]?.props.children);

    expect(labels).toEqual([
      "B2",
      "2",
      "Open air",
      "B1",
      "B2",
      "B2M",
      "B3",
      "B4",
      "B5",
      ...Array.from({ length: 21 }, (_, i) => String(i + 1)),
      "Other",
    ]);
  });

  it("T-LEVEL-006: the A and B choice shows for levels 1 to 21 only and is saved as one value", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Harbour Tower");

    expect(screen.queryByTestId("level-suffix")).toBeNull();
    await chooseLevel("3");
    const suffix = screen.getByTestId("level-suffix");
    expect(within(suffix).getByRole("radio", { name: "None" })).toBeTruthy();
    expect(within(suffix).getByRole("radio", { name: "A" })).toBeTruthy();
    expect(within(suffix).getByRole("radio", { name: "B" })).toBeTruthy();

    for (const other of ["B2", "Open air", "Other"]) {
      await chooseLevel(other);
      expect(screen.queryByTestId("level-suffix")).toBeNull();
    }

    await chooseLevel("3");
    await fireEvent.press(
      within(screen.getByTestId("level-suffix")).getByRole("radio", {
        name: "A",
      }),
    );
    await typeLot("145");
    await pressButton("Save");
    await waitFor(async () =>
      expect(await app.parking.listParkings()).toHaveLength(1),
    );
    expect((await app.parking.listParkings())[0]?.items[0]?.level).toBe("3A");
  });

  it("T-LEVEL-008: picking Other shows the text field", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Harbour Tower");
    expect(screen.queryByLabelText("Level on the sign")).toBeNull();

    await chooseLevel("Other");
    const input = await screen.findByLabelText("Level on the sign");
    await fireEvent.changeText(input, "Mezzanine");
    await typeLot("145");
    await pressButton("Save");

    await waitFor(async () =>
      expect(await app.parking.listParkings()).toHaveLength(1),
    );
    expect((await app.parking.listParkings())[0]?.items[0]?.level).toBe(
      "MEZZANINE",
    );
  });

  it('T-ZONE-016: the Zone dropdown and its "Add zone" row show only when the building has zones', async () => {
    await seedBuildings();
    await renderForm();

    await chooseBuilding("Harbour Tower");
    expect(screen.queryByLabelText(/^Zone/)).toBeNull();

    await chooseBuilding("Mall One");
    await pressButton(/^Zone/);
    const rows = within(await screen.findByTestId("zone-list")).getAllByTestId(
      "zone-row",
    );
    expect(within(rows.at(-1)!).getByText("Add zone")).toBeTruthy();
    expect(within(rows[0]!).getByText("Green Zone")).toBeTruthy();
  });

  it('T-ZONE-017: a building without zones shows the small "Add zone" action', async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Harbour Tower");

    expect(screen.queryByLabelText(/^Zone/)).toBeNull();
    expect(screen.getByRole("button", { name: "Add zone" })).toBeTruthy();
  });

  it("T-ZONE-018: each zone has rename and delete actions", async () => {
    await seedBuildings();
    await renderForm();
    await chooseBuilding("Mall One");

    await pressButton(/^Zone/);
    const list = await screen.findByTestId("zone-list");

    expect(
      within(list).getByRole("button", { name: "Rename Green Zone" }),
    ).toBeTruthy();
    expect(
      within(list).getByRole("button", { name: "Delete Green Zone" }),
    ).toBeTruthy();
  });

  it("T-ZONE-011: the refused zone delete shows a plain explanation", async () => {
    const { mall, zone } = await seedBuildings();
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: "B2",
      lotNumber: "A1",
      parkedOn: "2026-06-10",
    });
    await renderForm();
    await chooseBuilding("Mall One");
    await pressButton(/^Zone/);

    await pressButton("Delete Green Zone");
    expect(alertSpy).toHaveBeenCalledTimes(1);
    await act(async () => lastAlertButtons(alertSpy)[1]!.onPress?.());

    expect(
      await screen.findByText(
        "This is used by a saved parking, so it cannot be deleted.",
      ),
    ).toBeTruthy();
    expect((await app.buildings.getBuilding(mall.id))?.zones).toHaveLength(1);
  });

  it("T-ZONE-019: deleting a zone asks first, and only Delete removes it", async () => {
    const { mall } = await seedBuildings();
    await renderForm();
    await chooseBuilding("Mall One");
    await pressButton(/^Zone/);
    await pressButton("Delete Green Zone");

    const [title, message] = alertSpy.mock.calls[0] as [string, string];
    expect(title).toBe("Delete Green Zone?");
    expect(message).toBe("This cannot be undone.");
    const buttons = lastAlertButtons(alertSpy);
    expect(buttons.map((b) => b.text)).toEqual(["Cancel", "Delete"]);
    expect(buttons[1]!.style).toBe("destructive");
    const before = (await app.buildings.getBuilding(mall.id))!.zones.length;

    await act(async () => buttons[0]!.onPress?.());
    expect((await app.buildings.getBuilding(mall.id))!.zones).toHaveLength(before);

    await act(async () => buttons[1]!.onPress?.());
    await waitFor(async () =>
      expect((await app.buildings.getBuilding(mall.id))!.zones.map((z) => z.name)).not.toContain("Green Zone"),
    );
  });

  it("T-BLD-012: the refused building delete shows a plain explanation", async () => {
    const { mall, zone } = await seedBuildings();
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: "B2",
      lotNumber: "A1",
      parkedOn: "2026-06-10",
    });
    await renderForm();
    const list = await openBuildingList();

    await fireEvent.press(
      within(list).getByRole("button", { name: "Edit Mall One" }),
    );
    await fireEvent.press(
      await within(list).findByRole("button", { name: "Delete" }),
    );

    expect(
      await screen.findByText(
        "This is used by a saved parking, so it cannot be deleted.",
      ),
    ).toBeTruthy();
    expect(await app.buildings.getBuilding(mall.id)).not.toBeNull();
  });

  it('T-BLD-016: tapping "Add <name>" saves the building and selects it', async () => {
    await renderForm();
    const list = await openBuildingList();

    await fireEvent.changeText(
      within(list).getByLabelText("Filter buildings"),
      "Mall Two",
    );
    await fireEvent.press(
      await within(list).findByRole("button", { name: "Add Mall Two" }),
    );

    expect(await screen.findByLabelText("Building, Mall Two")).toBeTruthy();
    expect((await app.buildings.listBuildings()).map((b) => b.name)).toEqual([
      "Mall Two",
    ]);
  });

  it("T-BLD-017: while loading the building sheet shows placeholders, not the empty text or Set home", async () => {
    jest
      .spyOn(app.buildings, "listBuildings")
      .mockReturnValue(new Promise(() => undefined));
    await renderForm();
    const list = await openBuildingList();

    expect(within(list).getByLabelText("Loading")).toBeTruthy();
    expect(
      within(list).queryByText("Type a name to add your first building."),
    ).toBeNull();
    expect(within(list).queryByLabelText("Set home")).toBeNull();
  });

  it("T-BLD-018: a failed read shows a plain message and Try again reads the list again", async () => {
    await seedBuildings();
    const read = jest
      .spyOn(app.buildings, "listBuildings")
      .mockRejectedValueOnce(new Error("disk I/O error at /data/db"));
    await renderForm();
    const list = await openBuildingList();

    expect(
      await within(list).findByText("Could not load your buildings."),
    ).toBeTruthy();
    expect(within(list).queryByText(/disk|error at/i)).toBeNull();
    expect(
      within(list).queryByText("Type a name to add your first building."),
    ).toBeNull();

    await fireEvent.press(
      within(list).getByRole("button", { name: "Try again" }),
    );
    expect(await within(list).findByText("Mall One")).toBeTruthy();
    expect(within(list).queryByText("Could not load your buildings.")).toBeNull();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("T-HOME-005: the Home row shows at the top with a home icon", async () => {
    const { mall } = await seedBuildings();
    await app.buildings.setHome(mall.id);
    await renderForm();
    const list = await openBuildingList();

    const rows = within(list).getAllByTestId("building-row");
    expect(within(rows[0]!).getByText("Mall One")).toBeTruthy();
    expect(within(rows[0]!).getByLabelText("Home")).toBeTruthy();
    expect(within(rows[1]!).queryByLabelText("Home")).toBeNull();
  });

  it('T-HOME-006: with no Home the top row reads "Set home"', async () => {
    await seedBuildings();
    await renderForm();
    const list = await openBuildingList();

    const rows = within(list).getAllByTestId("building-row");
    expect(within(rows[0]!).getByText("Set home")).toBeTruthy();
  });

  it("T-HOME-007: choosing Home selects the building and leaves zone, level and lot empty", async () => {
    const { mall } = await seedBuildings();
    await app.buildings.setHome(mall.id);
    await renderForm();
    const list = await openBuildingList();

    await fireEvent.press(
      within(within(list).getAllByTestId("building-row")[0]!).getByText(
        "Mall One",
      ),
    );

    expect(await screen.findByLabelText("Building, Mall One")).toBeTruthy();
    expect(screen.getByLabelText("Zone")).toBeTruthy();
    expect(screen.getByLabelText("Level")).toBeTruthy();
    expect(lotValue()).toBe("");
  });

  it("T-DATA-003: the confirmation text mentions the phone's backup and cancelling changes nothing", async () => {
    await seedBuildings();
    await renderForm();
    const list = await openBuildingList();

    await fireEvent.press(
      within(list).getByRole("button", { name: "Delete all my data" }),
    );

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [, message] = alertSpy.mock.calls[0] as [string, string];
    expect(message).toMatch(BACKUP_TEXT);
    expect(message).toMatch(/next backup/i);
    const buttons = lastAlertButtons(alertSpy);
    await act(async () => {
      buttons.find((b) => b.style === "cancel")?.onPress?.();
    });
    expect(deleteAll).not.toHaveBeenCalled();
    expect(await app.buildings.listBuildings()).toHaveLength(2);

    await fireEvent.press(
      within(list).getByRole("button", { name: "Delete all my data" }),
    );
    await act(async () => {
      lastAlertButtons(alertSpy)
        .find((b) => b.style === "destructive")
        ?.onPress?.();
    });
    expect(deleteAll).toHaveBeenCalledTimes(1);
  });

  it("T-DATA-004: the button sits at the bottom of the building list", async () => {
    await seedBuildings();
    await renderForm();
    const list = await openBuildingList();

    const names = within(list)
      .getAllByRole("button")
      .map((b) => b.props.accessibilityLabel as string);
    expect(names.at(-1)).toBe("Delete all my data");
    expect(names.indexOf("Edit Mall One")).toBeLessThan(names.length - 1);
  });
});

describe("add parking form with large text", () => {
  // act is async in Testing Library v14, so it has to be awaited or the render that follows is lost
  async function setFontScale(fontScale: number): Promise<void> {
    jest.spyOn(PixelRatio, "getFontScale").mockReturnValue(fontScale);
    await act(async () => {
      Dimensions.set({
        window: { width: 360, height: 800, scale: 2, fontScale },
        screen: { width: 360, height: 800, scale: 2, fontScale },
      });
    });
  }

  afterEach(async () => {
    jest.restoreAllMocks();
    await setFontScale(2);
  });

  it("T-UI-007: at font scale 2 the lot field stacks below the level", async () => {
    const app = createFakeApp();

    await setFontScale(1);
    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();
    expect(
      StyleSheet.flatten(screen.getByTestId("level-lot-row").props.style)
        ?.flexDirection,
    ).toBe("row");
    await cleanup();

    await setFontScale(2);
    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();
    expect(
      StyleSheet.flatten(screen.getByTestId("level-lot-row").props.style)
        ?.flexDirection,
    ).toBe("column");
  });
});
