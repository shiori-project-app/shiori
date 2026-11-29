import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

export const usePlayOnOpen = (play, canPlay) => {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();

  const shouldPlay = state?.playOnOpen === true;

  useEffect(() => {
    if (!shouldPlay || !canPlay) return;

    play();
    navigate({ pathname, search }, { replace: true, state: null });
  }, [shouldPlay, canPlay, play, navigate, pathname, search]);
};
