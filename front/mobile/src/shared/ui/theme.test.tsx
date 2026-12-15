import { render, screen } from '@testing-library/react-native';
import { Text, useColorScheme } from 'react-native';
import { darkPalette, lightPalette, themedStyles, usePalette } from './theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: jest.fn() }));
const colorScheme = useColorScheme as jest.MockedFunction<typeof useColorScheme>;

const useStyles = themedStyles((palette) => ({ title: { color: palette.text } }));

function Probe() {
  const palette = usePalette();
  const styles = useStyles();
  return <Text style={[styles.title, { backgroundColor: palette.background }]}>Hola</Text>;
}

describe('tema', () => {
  it('las dos paletas tienen los mismos colores', () => {
    expect(Object.keys(darkPalette).sort()).toEqual(Object.keys(lightPalette).sort());
  });

  it.each([
    ['claro', 'light', lightPalette],
    ['oscuro', 'dark', darkPalette],
    ['sin preferencia (claro)', null, lightPalette],
  ] as const)('con el celular en %s usa su paleta', async (_, scheme, palette) => {
    colorScheme.mockReturnValue(scheme);
    await render(<Probe />);
    expect(screen.getByText('Hola')).toHaveStyle({ color: palette.text, backgroundColor: palette.background });
  });
});
