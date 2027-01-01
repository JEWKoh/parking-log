/**
 * A small stand-in for expo-router in screen tests.
 * Use it with: jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));
 */
import { useEffect, type ReactNode } from 'react';

export const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  dismiss: jest.fn(),
  setParams: jest.fn(),
  canGoBack: jest.fn(() => true),
};

type Params = Record<string, string | string[] | undefined>;

export const routeParams: { current: Params } = { current: {} };

export const tabScreens = new Map<string, { name: string; title?: string; headerShown?: boolean }>();

/** The screenOptions the last rendered Tabs received. */
export const tabsScreenOptions: { current: Record<string, any> | undefined } = { current: undefined };

export function resetRouterMock(): void {
  tabsScreenOptions.current = undefined;
  preventRemove.current = null;
  for (const fn of Object.values(mockRouter)) fn.mockClear();
  routeParams.current = {};
  tabScreens.clear();
}

export const router = mockRouter;

export function useRouter() {
  return mockRouter;
}

export function useLocalSearchParams(): Params {
  return routeParams.current;
}

export const useGlobalSearchParams = useLocalSearchParams;

export function useFocusEffect(effect: () => void | (() => void)): void {
  useEffect(effect, [effect]);
}

export function useNavigation() {
  return {
    addListener: () => () => undefined,
    setOptions: jest.fn(),
    goBack: mockRouter.back,
    dispatch: jest.fn(),
    canGoBack: mockRouter.canGoBack,
  };
}

/** What the last rendered screen passed to usePreventRemove. */
export const preventRemove: {
  current: { prevent: boolean; handler: (event: { data: { action: unknown }; repeat: () => void }) => void } | null;
} = { current: null };

export function usePreventRemove(
  prevent: boolean,
  handler: (event: { data: { action: unknown }; repeat: () => void }) => void,
): void {
  preventRemove.current = { prevent, handler };
}

export function Link({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

export function Redirect() {
  return null;
}

export function Slot({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function Screen(props: { name?: string; options?: { title?: string; headerShown?: boolean } }) {
  if (props.name) {
    tabScreens.set(props.name, {
      name: props.name,
      title: props.options?.title,
      headerShown: props.options?.headerShown,
    });
  }
  return null;
}

export const Stack = Object.assign(({ children }: { children?: ReactNode }) => <>{children}</>, {
  Screen,
});

export const Tabs = Object.assign(
  ({ children, screenOptions }: { children?: ReactNode; screenOptions?: Record<string, any> }) => {
    tabsScreenOptions.current = screenOptions;
    return <>{children}</>;
  },
  { Screen },
);
