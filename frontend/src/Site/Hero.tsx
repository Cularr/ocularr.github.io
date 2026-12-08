import { ArrowDownToLine, Github, TriangleAlert } from 'lucide-react';
import React, { useCallback, useContext } from 'react';
import PrerenderContext from 'App/PrerenderContext';
import {
  isMobileDevice,
  platformName,
  Selection,
  toHash,
} from 'Download/platforms';
import DemoFrame, { DemoRequest } from './DemoFrame';
import styles from './Hero.module.css';

interface HeroProps {
  selection: Selection;
  demoRequest: DemoRequest | null;
}

function Hero({ selection, demoRequest }: HeroProps) {
  const isPrerender = useContext(PrerenderContext);
  const handleDownloadPress = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      window.history.replaceState(null, '', toHash(selection));
      document.getElementById('download')?.scrollIntoView();
    },
    [selection]
  );

  return (
    <section id="home" className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <h1 className={styles.title}>
            Ocularr is an automatic pull list for manga and comics.
          </h1>
          <div className={styles.side}>
            <p className={styles.lede}>
              It watches Usenet and BitTorrent RSS feeds for new chapters and
              issues of the series you follow, queues them up, then sorts and
              renames them once they arrive. When a better release comes along,
              it upgrades the file you already have. Bring your own reader.
            </p>
            <div className={styles.actions}>
              {isPrerender ? null : (
                <a
                  className={styles.primary}
                  href={toHash(selection)}
                  onClick={handleDownloadPress}
                >
                  <ArrowDownToLine size={18} />
                  {isMobileDevice()
                    ? 'See install options'
                    : `Download for ${platformName(selection)}`}
                </a>
              )}
              <a
                className={styles.secondary}
                href="https://github.com/cularr/ocularr"
              >
                <Github size={18} />
                Source on GitHub
              </a>
            </div>
            <p className={styles.facts}>
              Free and open source under GPL-3.0. A fork of Sonarr for manga and
              comics. A working computer is recommended.
            </p>
            <div className={styles.notice}>
              <TriangleAlert
                className={styles.noticeIcon}
                size={22}
                strokeWidth={2}
              />
              <div className={styles.noticeBody}>
                <strong className={styles.noticeTitle}>
                  Manga is in beta, comics are not fully supported yet
                </strong>
                <span>
                  Expect rough edges. Please{' '}
                  <a href="https://github.com/cularr/ocularr/issues">
                    report manga issues on GitHub
                  </a>
                  . Ah, wait...
                </span>
              </div>
            </div>
          </div>
        </div>

        <div id="demo" className={styles.demo}>
          <DemoFrame request={demoRequest} />
          {isPrerender ? (
            <p className={styles.caption}>
              <strong>Enable JavaScript to try it here.</strong> This is the
              Ocularr interface with a sample library.
              <br />
              Covers of AlphaPolis titles provided by Hanmoto.
            </p>
          ) : (
            <p className={styles.caption}>
              <strong>Try it here.</strong> This is the Ocularr interface,
              running in your browser with a sample library.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default Hero;
