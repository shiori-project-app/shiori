import { openExternally, showLibraryFile } from '@/api/clients/desktopClient';
import { Icon } from '@/components/common/Icon';

export const PlayerFileNotice = ({ file, title, children, extraActions }) => (
  <div className="player__error" role="alert">
    <h4 className="player__error-title">{title}</h4>

    <p>{children}</p>

    <div className="player__endcard-actions">
      <button type="button" className="btn btn--primary" onClick={() => openExternally(file.path)}>
        <Icon name="play" />
        Open in video player
      </button>

      <button type="button" className="btn" onClick={() => showLibraryFile(file.path)}>
        <Icon name="folder" />
        Show in folder
      </button>

      {extraActions}
    </div>
  </div>
);
