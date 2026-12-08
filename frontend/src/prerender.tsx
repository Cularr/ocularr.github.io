import React from 'react';
import { renderToString } from 'react-dom/server';
import App from 'App/App';
import PrerenderContext from 'App/PrerenderContext';

export default function prerender() {
  return renderToString(
    <PrerenderContext.Provider value={true}>
      <App />
    </PrerenderContext.Provider>
  );
}
