import { useTranslation } from 'react-i18next';
import { SpinnerArt } from './MediaSpinner/MediaSpinner';
import './ChannelLoadingOverlay.css';

interface ChannelLoadingOverlayProps {
  channelName: string;
  loadingState: 'loading' | 'buffering' | 'unavailable';
  isSmall?: boolean;
}

export function ChannelLoadingOverlay({
  channelName,
  loadingState,
  isSmall = false,
}: ChannelLoadingOverlayProps) {
  const { t } = useTranslation('player');
  let statusText = '';
  let subtext = '';
  let showSpinner = true;
  let icon = '';

  if (loadingState === 'loading') {
    statusText = t('workingOnIt', { channel: channelName });
  } else if (loadingState === 'buffering') {
    statusText = t('buffering', { channel: channelName });
  } else if (loadingState === 'unavailable') {
    statusText = t('channelUnavailable', { channel: channelName });
    subtext = t('unableToReachStream');
    showSpinner = false;
    icon = '⚠️';
  }

  return (
    <div className={`channel-loading-overlay ${isSmall ? 'small' : ''} state-${loadingState}`}>
      <div className="channel-loading-content">
        {showSpinner ? (
          <div className="channel-loading-spinner-container">
            <SpinnerArt />
          </div>
        ) : (
          <div className="channel-loading-icon">{icon}</div>
        )}
        <div className="channel-loading-text">
          <span className="channel-loading-status">{statusText}</span>
          {subtext && <span className="channel-loading-subtext">{subtext}</span>}
        </div>
      </div>
    </div>
  );
}
