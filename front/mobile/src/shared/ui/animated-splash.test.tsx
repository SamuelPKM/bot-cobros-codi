import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { AccessibilityInfo } from 'react-native';
import { AnimatedSplash } from './animated-splash';

jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(() => Promise.resolve()) }));

const layout = { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } };

describe('AnimatedSplash', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    ['con movimiento', false],
    ['con «reducir movimiento»', true],
  ])('%s: quita el splash nativo al pintarse y avisa al terminar', async (_, reduce) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
    const onDone = jest.fn();
    await render(<AnimatedSplash onDone={onDone} />);

    const splash = screen.getByTestId('animated-splash', { includeHiddenElements: true });
    await act(async () => fireEvent(splash, 'layout', layout));
    expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();

    await act(async () => jest.advanceTimersByTime(3000));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('es decorativa: el lector de pantalla no la lee', async () => {
    await render(<AnimatedSplash onDone={jest.fn()} />);
    expect(screen.queryByText('Cóbrale')).toBeNull();
    expect(screen.getByText('Cóbrale', { includeHiddenElements: true })).toBeTruthy();
  });
});
