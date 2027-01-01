/**
 * Replays a Maestro flow on the real screens in Node, with the real services on node:sqlite. It reads the part of
 * YAML and the commands that the flows in .maestro use, and it is stricter than Maestro: a tap that fits two
 * controls is an error. It does not replace the emulator: layout, scrolling, the keyboard and the screens of Android are not checked here.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View, type AlertButton } from 'react-native';

import TrendsTab from '@/app/(tabs)/trends';
import EditParkingRoute from '@/app/parking/[id]';
import NewParkingRoute from '@/app/parking/new';
import { deleteAllData } from '@/features/parking';
import { createPhotoService } from '@/features/photos';
import { ParkingListScreen } from '@/screens/parking-list';
import { openDatabases } from '@/shared/db';
import type { Databases } from '@/shared/db/types';
import { ServicesProvider, type AppServices } from '@/shared/services';

import { createSqliteApp, type TestApp } from './app';
import { createNodeSqliteOpener } from './node-sqlite-db';
import { createFakeCamera, createFakeGallery, createFakeProcessor, createFakeTemp } from './photo-fakes';
import { mockRouter, preventRemove, resetRouterMock, routeParams } from './router-mock';

type Value = string | Value[] | { [key: string]: Value };
export interface Step {
  command: string;
  value: Value;
}
export interface Flow {
  header: Record<string, string>;
  steps: Step[];
}

// --- Reading -----------------------------------------------------------------------------------

function unquote(text: string): string {
  const quoted = /^"(.*)"$|^'(.*)'$/.exec(text.trim());
  return quoted ? (quoted[1] ?? quoted[2] ?? '') : text.trim();
}

interface Line {
  indent: number;
  text: string;
}

/** A list or a map at one indent. Comments and blank lines are already gone. */
function readBlock(lines: Line[], indent: number): Value {
  const isList = lines[0]?.text.startsWith('- ') ?? false;
  const list: Value[] = [];
  const map: Record<string, Value> = {};
  while (lines.length > 0 && lines[0]!.indent === indent) {
    const line = lines.shift()!;
    const body = isList ? line.text.slice(2) : line.text;
    const pair = /^([A-Za-z]\w*):(?:\s+(.*))?$/.exec(body);
    let value: Value = unquote(body);
    if (pair) {
      value = pair[2] !== undefined ? unquote(pair[2]) : lines[0] && lines[0].indent > indent ? readBlock(lines, lines[0].indent) : '';
      if (isList) value = { [pair[1]!]: value };
      else map[pair[1]!] = value;
    }
    if (isList) list.push(value);
  }
  if (lines[0] && lines[0].indent > indent) throw new Error(`Unreadable line in the flow: ${lines[0].text}`);
  return isList ? list : map;
}

export function readFlow(path: string): Flow {
  const [headerText = '', stepsText = ''] = readFileSync(path, 'utf8').split(/^---\s*$/m);
  const linesOf = (text: string): Line[] =>
    text
      .split('\n')
      .filter((line) => !/^\s*(#.*)?$/.test(line))
      .map((line) => ({ indent: line.length - line.trimStart().length, text: line.trim() }));
  const steps = readBlock(linesOf(stepsText), 0) as Value[];
  return {
    header: readBlock(linesOf(headerText), 0) as Record<string, string>,
    steps: steps.map((step) => {
      if (typeof step === 'string') return { command: step, value: '' };
      const [command, value] = Object.entries(step)[0]!;
      return { command, value: value as Value };
    }),
  };
}

function fill(value: Value, env: Record<string, string>): Value {
  if (typeof value === 'string') {
    return value.replace(/\$\{(\w+)\}/g, (_, name: string) => {
      const known = env[name];
      if (known === undefined) throw new Error(`${name} has no value`);
      return known;
    });
  }
  if (Array.isArray(value)) return value.map((item) => fill(item, env));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fill(item, env)]));
}

// --- The app in Node ---------------------------------------------------------------------------

type Place = { name: 'list' } | { name: 'trends' } | { name: 'new' } | { name: 'edit'; id: string };

/** The navigation of src/app with plain state: two tabs and a form on top. */
function Navigation() {
  const [tab, setTab] = useState<'list' | 'trends'>('list');
  const [form, setForm] = useState<Place | null>(null);
  useEffect(() => {
    mockRouter.push.mockImplementation((to: string | { params: { id: string } }) => {
      if (typeof to === 'string') setForm({ name: 'new' });
      else {
        routeParams.current = { id: to.params.id };
        setForm({ name: 'edit', id: to.params.id });
      }
    });
    mockRouter.back.mockImplementation(() => {
      preventRemove.current = null;
      setForm(null);
    });
  }, []);
  if (form) return form.name === 'new' ? <NewParkingRoute /> : <EditParkingRoute />;
  return (
    <View>
      <Text>{tab === 'list' ? 'Parking' : 'Trends'}</Text>
      {tab === 'list' ? <ParkingListScreen /> : <TrendsTab />}
      <Pressable accessibilityRole="button" onPress={() => setTab('list')}>
        <Text>Parking</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setTab('trends')}>
        <Text>Trends</Text>
      </Pressable>
    </View>
  );
}

type Node = ReturnType<typeof screen.getByText>;

interface Dialog {
  title: string;
  message: string;
  buttons: AlertButton[];
}

const ANDROID_CONFIRM = 'android:id/button1';
const ANDROID_DENY = 'com.android.permissioncontroller:id/permission_deny_button';
/** What the photo picker of Android shows. Seen as texts only while it is open. */
const PICKER = ['Photo taken on Jan 1, 2027 8:00:00 AM', 'Add (1)'];

export interface ReplayOptions {
  /** The database file. It is created when it is missing, and it stays after a restart. */
  databasePath: string;
  env?: Record<string, string>;
}

/** Runs the flow and throws at the first step that does not fit the screens. Returns the number of steps. */
export async function replay(path: string, { databasePath, env = {} }: ReplayOptions): Promise<number> {
  let databases: Databases | null = null;
  let app: TestApp | null = null;
  let dialog: Dialog | null = null;
  let focused: Node | null = null;
  let picker: (() => void) | null = null;
  let permissionQuestion: (() => void) | null = null;
  let cameraAllowed = true;
  let steps = 0;
  const alerts = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
    dialog = { title: title ?? '', message: message ?? '', buttons: [...(buttons ?? [])] };
  });
  const settle = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 15)));

  async function stop() {
    await cleanup();
    await databases?.close();
    databases = null;
    dialog = null;
  }

  async function launch(options: Value) {
    await stop();
    const settings = typeof options === 'object' && !Array.isArray(options) ? options : {};
    const opener = createNodeSqliteOpener(databasePath);
    if (settings['clearState'] === 'true') await opener.removeDatabase();
    cameraAllowed = (settings['permissions'] as Record<string, string> | undefined)?.['all'] !== 'deny';
    databases = await openDatabases(opener);
    resetRouterMock();
    app = createSqliteApp(databases, { now: new Date(), idPrefix: `start-${Date.now()}-${steps}` });
    const gallery = createFakeGallery();
    const camera = createFakeCamera();
    gallery.pickPhotos = () =>
      new Promise((resolve) => {
        picker = () => resolve([{ uri: 'file:///cache/picked.jpg' }]);
      });
    camera.takePhoto = () =>
      new Promise((resolve) => {
        if (cameraAllowed) throw new Error('The camera is a screen of Android and is not replayed');
        permissionQuestion = () => resolve({ status: 'denied' });
      });
    let photoNumber = 0;
    const photos = createPhotoService({
      repository: app.photoRepository,
      store: app.photoStore,
      gallery,
      camera,
      processor: createFakeProcessor(),
      temp: createFakeTemp(),
      clock: app.clock,
      newId: () => `photo-${(photoNumber += 1)}`,
    });
    const { write } = databases;
    const store = app.photoStore;
    const services: AppServices = { ...app, photos, deleteAllData: () => deleteAllData(write, opener, store) };
    await render(
      <ServicesProvider services={services}>
        <Navigation />
      </ServicesProvider>,
    );
    await settle();
  }

  /** The newest open sheet, or the whole screen. */
  function top(): Node {
    const open = screen.container.queryAll((node) => String(node.type) === 'Modal');
    return open.at(-1) ?? screen.container;
  }

  function shownText(node: Node): string[] {
    const own = [node.props.accessibilityLabel, node.props.value, node.props.defaultValue];
    const words = node.children.filter((child): child is string => typeof child === 'string').join('');
    return [...own, words].filter((text: unknown): text is string => typeof text === 'string' && text !== '');
  }

  function matching(pattern: string, everywhere = false): Node[] {
    const wanted = new RegExp(`^(?:${pattern})$`, 'i');
    const from = everywhere ? screen.container : top();
    return from.queryAll((node) => shownText(node).some((text) => wanted.test(text)), { matchDeepestOnly: false });
  }

  /** The control a tap on this element reaches. */
  function controlOf(node: Node): Node | null {
    for (let at: Node | null = node; at; at = at.parent) {
      if (at.props.onClick || String(at.type) === 'TextInput') return at;
    }
    return null;
  }

  function visible(pattern: string): boolean {
    const wanted = new RegExp(`^(?:${pattern})$`, 'i');
    if (dialog) return [dialog.title, dialog.message, ...dialog.buttons.map((button) => button.text ?? '')].some((text) => wanted.test(text));
    if (picker) return PICKER.some((text) => wanted.test(text));
    return matching(pattern).length > 0;
  }

  async function pressDialog(button: AlertButton | undefined, what: string) {
    if (!button) throw new Error(`The dialog has no ${what}`);
    dialog = null;
    await act(async () => button.onPress?.());
    await settle();
  }

  async function tap(value: Value) {
    const target = typeof value === 'string' ? { text: value } : (value as Record<string, string>);
    if (target['id'] === ANDROID_CONFIRM) return pressDialog(dialog?.buttons.find((button) => button.style !== 'cancel'), 'confirm button');
    if (target['id'] === ANDROID_DENY) {
      const answer = permissionQuestion;
      permissionQuestion = null;
      if (!answer && target['optional'] !== 'true') throw new Error('No permission question is open');
      await act(async () => answer?.());
      return settle();
    }
    const pattern = target['text'] ?? '';
    const wanted = new RegExp(`^(?:${pattern})$`, 'i');
    if (dialog) return pressDialog(dialog.buttons.find((button) => wanted.test(button.text ?? '')), `button "${pattern}"`);
    if (picker) {
      if (!visible(pattern)) throw new Error(`The photo picker does not show "${pattern}"`);
      if (wanted.test('Add (1)')) {
        const done = picker;
        picker = null;
        await act(async () => done());
      }
      return settle();
    }
    const controls = [...new Set(matching(pattern).map(controlOf).filter((node): node is Node => node !== null))];
    // A label above a field has the same words as the field: Maestro reaches the field.
    if (controls.length !== 1) throw new Error(`"${pattern}" fits ${controls.length} controls`);
    const [control] = controls as [Node];
    if (String(control.type) === 'TextInput') {
      focused = control;
      return;
    }
    await fireEvent.press(control);
    await settle();
  }

  async function type(change: (before: string) => string) {
    if (!focused) throw new Error('No field was tapped before typing');
    const label = String(focused.props.accessibilityLabel);
    const field = matching(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).find((node) => String(node.type) === 'TextInput');
    if (!field) throw new Error(`The field "${label}" is gone`);
    await fireEvent.changeText(field, change(String(field.props.value ?? '')));
    await settle();
  }

  async function back() {
    const sheet = screen.container.queryAll((node) => String(node.type) === 'Modal').at(-1);
    if (sheet) await fireEvent(sheet, 'requestClose');
    else if (preventRemove.current?.prevent) {
      const { handler } = preventRemove.current;
      await act(async () => handler({ data: { action: { type: 'GO_BACK' } }, repeat: () => mockRouter.back() }));
    } else await act(async () => mockRouter.back());
    await settle();
  }

  /** A long list renders its rows only when it is scrolled. */
  async function scrollDown(page: number) {
    for (const list of top().queryAll((node) => typeof node.props.onScroll === 'function')) {
      await fireEvent(list, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 384, height: 600 } } });
      await fireEvent(list, 'contentSizeChange', 384, 60000);
      await fireEvent.scroll(list, {
        nativeEvent: { contentOffset: { x: 0, y: page * 600 }, contentSize: { width: 384, height: 60000 }, layoutMeasurement: { width: 384, height: 600 } },
      });
    }
  }

  async function runSteps(file: string, values: Record<string, string>): Promise<void> {
    for (const step of readFlow(file).steps) {
      const value = fill(step.value, values);
      const field = (name: string): string => (typeof value === 'string' ? value : String((value as Record<string, Value>)[name]));
      steps += 1;
      try {
        if (step.command === 'runFlow') {
          const inner = typeof value === 'string' ? {} : ((value as Record<string, Value>)['env'] as Record<string, string>);
          await runSteps(join(dirname(file), field('file')), { ...values, ...inner });
        } else if (step.command === 'launchApp') await launch(value);
        else if (step.command === 'stopApp') await stop();
        else if (step.command === 'tapOn') await tap(value);
        else if (step.command === 'inputText') await type((before) => before + field(''));
        else if (step.command === 'eraseText') await type(() => '');
        else if (step.command === 'back') await back();
        else if (['assertVisible', 'scrollUntilVisible', 'extendedWaitUntil', 'assertNotVisible'].includes(step.command)) {
          const gone = step.command === 'assertNotVisible' || (typeof value === 'object' && 'notVisible' in value);
          const pattern = typeof value === 'string' ? value : field(gone ? 'notVisible' : step.command === 'scrollUntilVisible' ? 'element' : 'visible');
          // The screens load their data and the clean-up waits 250 ms, so give a text one second.
          for (let wait = 0; wait < 60 && visible(pattern) === gone; wait += 1) {
            if (step.command === 'scrollUntilVisible') await scrollDown(wait + 1);
            await settle();
          }
          if (visible(pattern) === gone) throw new Error(`"${pattern}" is ${gone ? 'still' : 'not'} on the screen`);
        } else if (!['hideKeyboard', 'takeScreenshot', 'addMedia'].includes(step.command)) throw new Error('The command is not known here');
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('Step ')) throw error;
        throw new Error(`Step "${step.command} ${JSON.stringify(value)}" in ${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  try {
    await runSteps(path, env);
    return steps;
  } finally {
    await stop();
    alerts.mockRestore();
  }
}
