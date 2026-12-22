import { useCallback, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { MessageDecor } from './components/MessageDecor';
import { FlowerCanvas } from './scene/FlowerCanvas';
import { BOUQUET_THEMES, type ThemeId } from './scene/themes';

export function App() {
  const [themeId, setThemeId] = useState<ThemeId>('classic');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showButterflies, setShowButterflies] = useState(true);
  const [bloomTrigger, setBloomTrigger] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);

  const theme = BOUQUET_THEMES[themeId];

  const handleSelectTheme = useCallback((id: ThemeId) => {
    setThemeId(id);
  }, []);

  const handleToggleRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
  }, []);

  const handleToggleButterflies = useCallback(() => {
    setShowButterflies((prev) => !prev);
  }, []);

  const handleReplayBloom = useCallback(() => {
    setBloomTrigger((n) => n + 1);
  }, []);

  const handleSendHearts = useCallback(() => {
    setBurstTrigger((n) => n + 1);
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden transition-colors duration-700"
      style={{
        background: `radial-gradient(ellipse 80% 70% at 50% 58%, ${theme.bgInner} 0%, ${theme.bgOuter} 78%)`,
      }}
    >
      {/* Subtle ambient vignette & halo */}
      <div className="scene-vignette pointer-events-none fixed inset-0 z-10" />

      {/* Delicate floating corner sparkle accents */}
      <div
        className="pointer-events-none fixed -top-24 -left-24 z-0 h-72 w-72 rounded-full blur-3xl opacity-30 transition-colors duration-700"
        style={{ background: theme.accentHex }}
      />
      <div
        className="pointer-events-none fixed -bottom-24 -right-24 z-0 h-72 w-72 rounded-full blur-3xl opacity-25 transition-colors duration-700"
        style={{ background: theme.accentHex }}
      />

      {/* Interactive 3D point-cloud SDF bouquet */}
      <FlowerCanvas
        theme={theme}
        autoRotate={autoRotate}
        showButterflies={showButterflies}
        bloomTrigger={bloomTrigger}
        burstTrigger={burstTrigger}
      />

      {/* Prominent glowing decorated headline: "Minh Anh dui lên nha !!!" */}
      <MessageDecor theme={theme} />

      {/* Minimal sleek interactive controls */}
      <ControlDock
        activeTheme={theme}
        autoRotate={autoRotate}
        showButterflies={showButterflies}
        onSelectTheme={handleSelectTheme}
        onToggleRotate={handleToggleRotate}
        onToggleButterflies={handleToggleButterflies}
        onReplayBloom={handleReplayBloom}
        onSendHearts={handleSendHearts}
      />
    </main>
  );
}

export default App;
