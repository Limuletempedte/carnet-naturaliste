import { inject, type BeforeSendEvent } from '@vercel/analytics';

/**
 * Mesure d'audience (Vercel Web Analytics) : nombre de visites et de pages vues,
 * pays, appareil, navigateur, page de provenance. Sans cookie tiers ; Vercel
 * reconnaît un visiteur par une empreinte de la requête effacée sous 24 h
 * (https://vercel.com/docs/analytics/privacy-policy). Aucun lien avec le compte.
 *
 * Le script est servi par Vercel sur le site lui-même (/_vercel/insights/*) :
 * la CSP 'self' de vercel.json suffit. Il faut que Web Analytics soit activé
 * dans le tableau de bord Vercel (onglet Analytics du projet), sinon le script
 * n'existe pas et rien n'est compté. Textes légaux : components/LegalPages.tsx
 * et docs/legal/registre-traitements.md (traitement 10).
 */

/**
 * Adresse envoyée sans paramètres ni fragment : le retour d'un lien de
 * récupération du compte y porte des jetons de connexion (`?code=…`,
 * `#access_token=…`). Une adresse illisible n'est pas envoyée.
 */
export const redactAudienceUrl = (event: BeforeSendEvent): BeforeSendEvent | null => {
    try {
        const url = new URL(event.url);
        return { ...event, url: `${url.origin}${url.pathname}` };
    } catch {
        return null;
    }
};

/** Charge le script de mesure, en production seulement. Renvoie vrai s'il est chargé. */
export const startAudienceMeasurement = (isProduction: boolean = import.meta.env.PROD): boolean => {
    if (!isProduction) return false;
    inject({ mode: 'production', beforeSend: redactAudienceUrl });
    return true;
};
