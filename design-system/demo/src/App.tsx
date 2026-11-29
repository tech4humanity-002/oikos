import { useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { t4hPortfolioTheme } from './generated-input/t4h-portfolio-theme';
import tokens from '../../portfolio-tokens.json';

type Layer = {
  id: string;
  name: string;
  purpose?: string;
  primary: string;
  dark: string;
  light: string;
  template: string;
};

const layers = tokens.layers as Layer[];
const templates = tokens.templates as { id: string; name: string; use: string }[];

export function App() {
  const [mode, setMode] = useState<'light' | 'dark'>('light');

  return (
    <Theme theme={t4hPortfolioTheme} mode={mode}>
      <main className="page" data-preview-mode={mode}>
        <header className="hero">
          <div className="eyebrow">OIKOS · T4H portfolio system</div>
          <h1>One design language. Every output.</h1>
          <p>
            Workbook-owned brand rules, implemented through Astryx for React
            and native token adapters for every other format.
          </p>
          <div className="actions">
            <Button variant="primary" onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}>
              Preview {mode === 'light' ? 'dark' : 'light'} mode
            </Button>
            <span className="mode-label">Currently showing {mode} mode</span>
          </div>
        </header>

        <section aria-labelledby="layers-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Integrity stack</div>
              <h2 id="layers-title">Seven colour layers</h2>
            </div>
            <p>Layer colour is an accent. The shared navy, white and slate base remains consistent.</p>
          </div>
          <div className="layer-grid">
            {layers.map((layer) => (
              <Card key={layer.id}>
                <div className="layer-card">
                  <div className="swatch" style={{ background: layer.primary }} />
                  <div className="layer-meta">
                    <strong>{layer.id} · {layer.name}</strong>
                    <span>Template {layer.template}</span>
                  </div>
                  <div className="colour-values">
                    <span><i style={{ background: layer.primary }} />{layer.primary}</span>
                    <span><i style={{ background: layer.dark }} />{layer.dark}</span>
                    <span><i style={{ background: layer.light }} />{layer.light}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="templates-title">
          <div className="eyebrow">Cross-format templates</div>
          <h2 id="templates-title">Three templates, not three design systems</h2>
          <div className="template-grid">
            {templates.map((template) => (
              <Card key={template.id}>
                <div className="template-card">
                  <span className="template-id">{template.id}</span>
                  <h3>{template.name}</h3>
                  <p>{template.use}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <footer>
          <span>Source: OIKOS portfolio workbook</span>
          <span>Astryx 0.7.18 · React 19.3.1</span>
          <span>Preview only · no production asset mutation</span>
        </footer>
      </main>
    </Theme>
  );
}