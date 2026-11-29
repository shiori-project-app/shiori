import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAY_ON_OPEN } from '@/constants/routes';
import { usePlayOnOpen } from '@/hooks/usePlayOnOpen';

const WATCH_PATH = '/watch/7/3';

const PlayerStandIn = ({ play, canPlay }) => {
  const location = useLocation();

  usePlayOnOpen(play, canPlay);

  return <output>{JSON.stringify({ pathname: location.pathname, state: location.state })}</output>;
};

const playerTree = (state, play, canPlay) => (
  <MemoryRouter initialEntries={[{ pathname: WATCH_PATH, state }]}>
    <PlayerStandIn play={play} canPlay={canPlay} />
  </MemoryRouter>
);

const openPlayer = (state) => {
  const play = vi.fn();

  render(playerTree(state, play, true));

  return play;
};

const currentLocation = () => JSON.parse(screen.getByRole('status').textContent);

describe('usePlayOnOpen', () => {
  afterEach(cleanup);

  it('leaves the episode paused when it was opened from a link', () => {
    expect(openPlayer(null)).not.toHaveBeenCalled();
  });

  it('plays once when the end card opened the episode', () => {
    expect(openPlayer(PLAY_ON_OPEN)).toHaveBeenCalledTimes(1);
  });

  it('clears the request so going back to this episode stays paused', () => {
    openPlayer(PLAY_ON_OPEN);

    expect(currentLocation()).toEqual({ pathname: WATCH_PATH, state: null });
  });

  it('waits, keeping the request, until playing is allowed', () => {
    const play = vi.fn();
    const { rerender } = render(playerTree(PLAY_ON_OPEN, play, false));

    expect(play).not.toHaveBeenCalled();
    expect(currentLocation().state).toEqual(PLAY_ON_OPEN);

    rerender(playerTree(PLAY_ON_OPEN, play, true));

    expect(play).toHaveBeenCalledTimes(1);
    expect(currentLocation().state).toBeNull();
  });
});
