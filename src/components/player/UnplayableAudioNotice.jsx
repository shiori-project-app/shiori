import { Icon } from '@/components/common/Icon';
import { PlayerFileNotice } from '@/components/player/PlayerFileNotice';
import { audioCodecName } from '@/utils/audioCodecs';

export const UnplayableAudioNotice = ({ file, codec, onWatchWithoutSound }) => (
  <PlayerFileNotice
    file={file}
    title="This episode has no sound in Shiori"
    extraActions={
      <button type="button" className="btn" onClick={onWatchWithoutSound}>
        <Icon name="mute" />
        Watch without sound
      </button>
    }
  >
    Its audio is {audioCodecName(codec)}, which Shiori’s player can’t decode. Your video player can play it with sound.
    Releases with AAC audio play here.
  </PlayerFileNotice>
);
