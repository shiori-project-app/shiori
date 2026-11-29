import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAudioCodecs } from '@/api/clients/desktopClient';
import { useUnplayableAudio } from '@/hooks/useUnplayableAudio';

vi.mock('@/api/clients/desktopClient', () => ({ getAudioCodecs: vi.fn() }));

const FIRST_FILE = { path: 'Show\\Show - 05.mkv' };
const SECOND_FILE = { path: 'Show\\Show - 06.mkv' };

const canPlayAacOnly = (type) => (type.includes('mp4a') ? 'probably' : '');

const renderUnplayableAudio = (file, player) =>
  renderHook(({ currentFile }) => useUnplayableAudio(currentFile, player), {
    initialProps: { currentFile: file },
  });

describe('useUnplayableAudio', () => {
  let player;

  beforeEach(() => {
    player = { play: vi.fn(), pause: vi.fn() };
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation(canPlayAacOnly);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the notice and pauses when no audio track can play', async () => {
    getAudioCodecs.mockResolvedValue(['eac3']);

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(result.current.isNoticeShown).toBe(true));

    expect(result.current.codec).toBe('eac3');
    expect(player.pause).toHaveBeenCalled();
  });

  it('allows playing once the check finds playable audio', async () => {
    getAudioCodecs.mockResolvedValue(['aac']);

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    expect(result.current.canPlay).toBe(false);

    await waitFor(() => expect(result.current.canPlay).toBe(true));
  });

  it('holds playing while the notice shows', async () => {
    getAudioCodecs.mockResolvedValue(['eac3']);

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(result.current.isNoticeShown).toBe(true));

    expect(result.current.canPlay).toBe(false);

    act(() => result.current.watchWithoutSound());

    expect(result.current.canPlay).toBe(true);
  });

  it('stays out of the way when the audio plays', async () => {
    getAudioCodecs.mockResolvedValue(['aac']);

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(getAudioCodecs).toHaveBeenCalled());

    expect(result.current.isNoticeShown).toBe(false);
    expect(player.pause).not.toHaveBeenCalled();
  });

  it('stays out of the way when the codecs can’t be read', async () => {
    getAudioCodecs.mockRejectedValue(new Error('unreadable'));

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(getAudioCodecs).toHaveBeenCalled());

    expect(result.current.isNoticeShown).toBe(false);
  });

  it('hides the notice and plays when watching without sound', async () => {
    getAudioCodecs.mockResolvedValue(['eac3']);

    const { result } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(result.current.isNoticeShown).toBe(true));
    act(() => result.current.watchWithoutSound());

    expect(result.current.isNoticeShown).toBe(false);
    expect(player.play).toHaveBeenCalled();
  });

  it('asks again for the next episode', async () => {
    getAudioCodecs.mockResolvedValue(['eac3']);

    const { result, rerender } = renderUnplayableAudio(FIRST_FILE, player);

    await waitFor(() => expect(result.current.isNoticeShown).toBe(true));
    act(() => result.current.watchWithoutSound());
    rerender({ currentFile: SECOND_FILE });

    await waitFor(() => expect(getAudioCodecs).toHaveBeenCalledWith(SECOND_FILE.path));
    await waitFor(() => expect(result.current.isNoticeShown).toBe(true));
  });
});
