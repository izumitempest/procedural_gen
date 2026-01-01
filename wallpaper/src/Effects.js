import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { html } from './html.js';

export const Effects = () => {
    return html`
        <${EffectComposer} disableNormalPass>
            <${Bloom} luminanceThreshold=${0.6} intensity=${0.4} />
            <${Vignette} eskil=${false} offset=${0.1} darkness=${0.6} />
        <//>
    `;
};
