import { beforeEach, describe, expect, it, vi } from 'vitest';

const { injectMock } = vi.hoisted(() => ({ injectMock: vi.fn() }));
vi.mock('@vercel/analytics', () => ({ inject: injectMock }));

import { redactAudienceUrl, startAudienceMeasurement } from '../services/audienceService';

describe('Mesure d\'audience (Vercel Web Analytics)', () => {
    beforeEach(() => injectMock.mockClear());

    it('ne charge rien hors production (développement, tests)', () => {
        expect(startAudienceMeasurement(false)).toBe(false);
        expect(injectMock).not.toHaveBeenCalled();
    });

    it('charge le script en production, avec le filtre des adresses', () => {
        expect(startAudienceMeasurement(true)).toBe(true);
        expect(injectMock).toHaveBeenCalledTimes(1);
        expect(injectMock).toHaveBeenCalledWith({ mode: 'production', beforeSend: redactAudienceUrl });
    });

    it("retire les paramètres et le fragment de l'adresse (jetons de connexion, code de récupération)", () => {
        expect(
            redactAudienceUrl({
                type: 'pageview',
                url: 'https://carnet-naturaliste.vercel.app/?code=abc123#access_token=xyz&type=recovery',
            })
        ).toEqual({ type: 'pageview', url: 'https://carnet-naturaliste.vercel.app/' });
    });

    it('garde le chemin de la page', () => {
        expect(redactAudienceUrl({ type: 'pageview', url: 'https://carnet-naturaliste.vercel.app/aide?x=1' })).toEqual({
            type: 'pageview',
            url: 'https://carnet-naturaliste.vercel.app/aide',
        });
    });

    it("n'envoie rien quand l'adresse est illisible", () => {
        expect(redactAudienceUrl({ type: 'pageview', url: 'pas une adresse' })).toBeNull();
    });
});
