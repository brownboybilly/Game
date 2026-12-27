import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import { ACHIEVEMENTS, HudSnapshot } from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { Hud } from './components/Hud';
import {
  AchievementsModal,
  ForgeModal,
  PauseModal,
  StatusModal,
} from './components/Modals';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<HudSnapshot | null>(null);
  const [overlay, setOverlay] = useState<'none' | 'forge' | 'achievements'>('none');
  const resumeOnCloseRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snap) => {
      setSnapshot(snap);
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewRun(params.get('seed') ?? undefined);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const openOverlay = (kind: 'forge' | 'achievements') => {
    const eng = engineRef.current;
    if (snapshot?.phase === 'playing' && eng) {
      resumeOnCloseRef.current = true;
      eng.setPaused(true);
    } else {
      resumeOnCloseRef.current = false;
    }
    setOverlay(kind);
  };

  const closeOverlay = () => {
    setOverlay('none');
    if (resumeOnCloseRef.current && engineRef.current) {
      resumeOnCloseRef.current = false;
      engineRef.current.setPaused(false);
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0D121A]">
      {/* Isolated live canvas mount */}
      <div className="fixed inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          aria-label="Paradox Vault fractal maze playfield"
          className="block w-full h-full cursor-crosshair touch-none"
        />
      </div>

      {snapshot?.phase === 'title' && overlay === 'none' && (
        <TitleScreen
          bestScore={snapshot.bestScore}
          deepestSector={snapshot.deepestSector}
          achievementsUnlocked={snapshot.achievementsUnlocked.length}
          achievementsTotal={ACHIEVEMENTS.length}
          onStart={() => engineRef.current?.startNewRun()}
          onOpenForge={() => openOverlay('forge')}
          onOpenAchievements={() => openOverlay('achievements')}
        />
      )}

      {snapshot &&
        (snapshot.phase === 'playing' || snapshot.phase === 'paused') && (
          <Hud
            snapshot={snapshot}
            onUsePowerUp={(k) => engineRef.current?.usePowerUp(k)}
            onDash={() => engineRef.current?.triggerDash()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onPause={() => engineRef.current?.setPaused(snapshot.phase !== 'paused')}
            onRestart={() => engineRef.current?.restartSector()}
            onOpenForge={() => openOverlay('forge')}
            onOpenAchievements={() => openOverlay('achievements')}
          />
        )}

      {snapshot?.phase === 'paused' && overlay === 'none' && (
        <PauseModal
          snapshot={snapshot}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.restartSector()}
          onNewSeed={() => engineRef.current?.newSeedSameSector()}
          onOpenForge={() => openOverlay('forge')}
          onOpenAchievements={() => openOverlay('achievements')}
          onTitle={() => engineRef.current?.returnToTitle()}
          onLaunchSeed={(code) => engineRef.current?.startNewRun(code)}
        />
      )}

      {snapshot &&
        (snapshot.phase === 'sector_clear' || snapshot.phase === 'gameover') && (
          <StatusModal
            snapshot={snapshot}
            mode={snapshot.phase}
            onPrimary={() => {
              if (snapshot.phase === 'sector_clear') {
                engineRef.current?.startNextSector();
              } else {
                engineRef.current?.startNewRun();
              }
            }}
            onTitle={() => engineRef.current?.returnToTitle()}
          />
        )}

      {snapshot && overlay === 'forge' && (
        <ForgeModal
          snapshot={snapshot}
          onSelectBoon={(b) => engineRef.current?.setBoon(b)}
          onSelectSigil={(s) => engineRef.current?.setSigil(s)}
          onUpgradeCharge={(k) => engineRef.current?.upgradeExtraCharge(k)}
          onClose={closeOverlay}
        />
      )}

      {snapshot && overlay === 'achievements' && (
        <AchievementsModal
          unlocked={snapshot.achievementsUnlocked}
          onClose={closeOverlay}
        />
      )}
    </main>
  );
}
