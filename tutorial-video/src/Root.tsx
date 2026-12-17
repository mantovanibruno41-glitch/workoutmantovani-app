import React from 'react';
import { Composition } from 'remotion';
import { Tutorial } from './Tutorial';
import { FPS, TIMELINE } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="TutorialAluno" component={Tutorial} width={1920} height={1080} fps={FPS} durationInFrames={TIMELINE.total} />
);
