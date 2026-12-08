import classNames from 'classnames';
import React, { useCallback, useContext } from 'react';
import PrerenderContext from 'App/PrerenderContext';
import { PlatformId, toHash } from './platforms';
import styles from './VariantTab.module.css';

interface VariantTabProps {
  id: string;
  platformId: PlatformId;
  name: string;
  isSelected: boolean;
  onPress: (id: string) => void;
}

function VariantTab({
  id,
  platformId,
  name,
  isSelected,
  onPress,
}: VariantTabProps) {
  const isPrerender = useContext(PrerenderContext);

  const handlePress = useCallback(() => {
    onPress(id);
  }, [id, onPress]);

  if (isPrerender) {
    return (
      <a
        className={classNames(styles.tab, isSelected && styles.isSelected)}
        href={toHash({ platform: platformId, variant: id })}
        aria-current={isSelected}
      >
        {name}
      </a>
    );
  }

  return (
    <button
      className={classNames(styles.tab, isSelected && styles.isSelected)}
      id={`variant-tab-${platformId}-${id}`}
      type="button"
      role="tab"
      aria-selected={isSelected}
      aria-controls="download-panel"
      tabIndex={isSelected ? 0 : -1}
      onClick={handlePress}
    >
      {name}
    </button>
  );
}

export default VariantTab;
