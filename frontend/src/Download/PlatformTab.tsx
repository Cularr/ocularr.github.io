import classNames from 'classnames';
import { LucideIcon } from 'lucide-react';
import React, { useCallback, useContext } from 'react';
import PrerenderContext from 'App/PrerenderContext';
import { PlatformId, selectPlatform, toHash } from './platforms';
import styles from './PlatformTab.module.css';

interface PlatformTabProps {
  id: PlatformId;
  name: string;
  icon: LucideIcon;
  isSelected: boolean;
  onPress: (id: PlatformId) => void;
}

function PlatformTab({
  id,
  name,
  icon: Icon,
  isSelected,
  onPress,
}: PlatformTabProps) {
  const isPrerender = useContext(PrerenderContext);

  const handlePress = useCallback(() => {
    onPress(id);
  }, [id, onPress]);

  if (isPrerender) {
    return (
      <a
        className={classNames(styles.tab, isSelected && styles.isSelected)}
        href={toHash(selectPlatform(id))}
        aria-current={isSelected}
      >
        <Icon size={18} strokeWidth={1.75} />
        <span>{name}</span>
      </a>
    );
  }

  return (
    <button
      className={classNames(styles.tab, isSelected && styles.isSelected)}
      id={`platform-tab-${id}`}
      type="button"
      role="tab"
      aria-selected={isSelected}
      aria-controls="download-panel"
      tabIndex={isSelected ? 0 : -1}
      onClick={handlePress}
    >
      <Icon size={18} strokeWidth={1.75} />
      <span>{name}</span>
    </button>
  );
}

export default PlatformTab;
