import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

test('app shell renders', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Parking Log')).toBeTruthy();
});
