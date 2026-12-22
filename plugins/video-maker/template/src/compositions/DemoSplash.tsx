import type {ReactElement} from 'react';
import {AbsoluteFill} from 'remotion';
import {fonts, fontWeights} from '../theme/fonts';
import {flatTravel} from '../theme/flat-travel';
import {demoConfig} from './demo-config';

interface DemoSplashProps {
  /** Phone width, used to scale type. */
  width: number;
}

/** Placeholder app splash screen (no third-party branding). */
export function DemoSplash({width}: DemoSplashProps): ReactElement {
  const unit = width / 100;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${flatTravel.colors.screen} 0%, ${flatTravel.colors.navyDeep} 100%)`,
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: fonts.display,
        color: flatTravel.colors.white,
        textAlign: 'center',
      }}
    >
      <div style={{fontWeight: fontWeights.bold, fontSize: unit * 16, letterSpacing: '-0.02em'}}>{demoConfig.brandShort}</div>
      <div style={{fontWeight: fontWeights.bold, fontSize: unit * 6.2, marginTop: unit * 1.5}}>{demoConfig.brandName}</div>
      <div style={{fontWeight: fontWeights.light, fontSize: unit * 4.2, marginTop: unit * 1}}>{demoConfig.tagline}</div>
    </AbsoluteFill>
  );
}
