import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAudioCodecs } from '@/api/clients/desktopClient';
import { useAsync } from '@/hooks/useAsync';
import { unplayableAudioCodec } from '@/utils/audioCodecs';

const canVideoElementPlay = (type) => document.createElement('video').canPlayType(type);

export const useUnplayableAudio = (file, { play, pause }) => {
  const { data: codecs, loading } = useAsync(() => getAudioCodecs(file.path), [file.path]);
  const [silentFilePath, setSilentFilePath] = useState(null);

  const codec = useMemo(() => unplayableAudioCodec(codecs ?? [], canVideoElementPlay), [codecs]);
  const isNoticeShown = codec !== null && silentFilePath !== file.path;

  useEffect(() => {
    if (isNoticeShown) pause();
  }, [isNoticeShown, pause]);

  const watchWithoutSound = useCallback(() => {
    setSilentFilePath(file.path);
    play();
  }, [file.path, play]);

  return { codec, canPlay: !loading && !isNoticeShown, isNoticeShown, watchWithoutSound };
};
