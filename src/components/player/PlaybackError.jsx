import { PlayerFileNotice } from '@/components/player/PlayerFileNotice';

export const PlaybackError = ({ file }) => (
  <PlayerFileNotice file={file} title="Shiori can’t play this file">
    Its video format isn’t supported here (this is usually HEVC / x265 on PCs without hardware support). Your video
    player can open it.
  </PlayerFileNotice>
);
