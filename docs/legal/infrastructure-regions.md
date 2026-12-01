# Documentation des regions d'hebergement de l'infrastructure

**Date de mise a jour** : 2026-12-01

---

## Vue d'ensemble

L'application Carnet Naturaliste s'appuie sur des services cloud pour l'authentification,
le stockage des donnees et la distribution du frontend. Ce document recense les regions
d'hebergement et les implications RGPD.

**Synthese : les donnees personnelles (compte, observations, photos, sons) sont hebergees
dans l'Union europeenne (Supabase, region `eu-central-1` / Francfort). Cela ne couvre pas les traitements tiers : Turnstile traite des signaux techniques
sur une infrastructure mondiale ; la mesure d'audience (Vercel Web Analytics) est stockée dans un lieu que Vercel ne précise pas ; l'assistant IA (Anthropic, facultatif, sur consentement par fonctionnalité) envoie la photo
(aide à l'identification), les chiffres du mois (bilan), le texte d'une note (note → fiche) ou une phrase de recherche (recherche en langage naturel) aux États-Unis ; les sauvegardes techniques sont décrites dans le registre.**

---

## 1. Supabase (Backend)

| Composant | Detail |
|---|---|
| Service | Supabase (supabase.com) |
| Sous-traitant | Supabase Inc. |
| Infrastructure | Amazon Web Services (AWS) |
| Region | `eu-central-1` (Francfort, Allemagne, UE) |
| Donnees hebergees | Base PostgreSQL (observations, auth users), Storage (photos, sons) |
| Transfert hors UE | **Non** — donnees hebergees dans l'UE |
| Garanties | SOC 2 Type II, chiffrement at-rest (AES-256), chiffrement in-transit (TLS 1.2+), DPA |

## 2. Vercel (Frontend)

| Composant | Detail |
|---|---|
| Service | Vercel (vercel.com) |
| Sous-traitant | Vercel Inc. |
| Infrastructure | Edge network global (CDN) |
| Region | Pas de region unique — CDN distribue globalement |
| Donnees hebergees | Le frontend public (bundles JS/CSS, assets statiques, configuration) et, depuis le 2026-12-01, les statistiques de la mesure d'audience (Web Analytics) : adresse de la page sans paramètres ni fragment, provenance, localisation approximative, système, navigateur, type d'appareil ; empreinte du visiteur effacée sous 24 heures |
| Transfert hors UE | Possible pour la mesure d'audience : Vercel ne précise pas le lieu de stockage de ces statistiques |
| Garanties | SOC 2 Type II, chiffrement in-transit (TLS 1.3), DPA |

> L'application est une SPA statique : les comptes, observations, photos et sons sont
> traités par Supabase (UE). Aucune fonction serveur Vercel ne les traite. Vercel reçoit
> seulement la mesure d'audience décrite au traitement 10 du [registre](registre-traitements.md).

## 3. Supabase Edge Functions (delete-account, ai-identify, ai-text)

| Composant | Detail |
|---|---|
| Service | Supabase Edge Functions |
| Region | Meme region que le projet Supabase (`eu-central-1`, UE) |
| Donnees traitees | `delete-account` : JWT token (verification), user ID (suppression). `ai-identify` : JWT token, photo réencodée et contexte (mois, pays, département, groupe, habitat), transmis à Anthropic. `ai-text` : JWT token ; pour le bilan du mois, chiffres agrégés du mois et noms d'espèces (ni lieu, ni GPS, ni commentaire, ni date précise) ; pour la note → fiche, le texte de la note tel qu'il est écrit (1 000 caractères au plus, lieux et noms compris ; ni date de la fiche, ni GPS, ni reste de la fiche) ; pour la recherche en langage naturel, la phrase telle qu'elle est écrite (200 caractères au plus, lieux et noms compris ; ni observation, ni position, ni date) ; transmis à Anthropic. |
| Donnees persistees | `delete-account` : aucune. `ai-identify` et `ai-text` : ni photo, ni chiffres, ni note, ni phrase de recherche, ni filtres, ni hypothèses, ni texte produit ; seulement une ligne de journal dans `ai_usage` (date, fonctionnalité, modèle, tokens, coût, statut), conservée 3 mois. Le texte du bilan est gardé dans le navigateur de l'utilisateur, pas sur le serveur ; la note n'est gardée nulle part (sauf dans le commentaire de la fiche, si l'utilisateur le choisit) ; les phrases de recherche interprétées sont gardées dans le navigateur de l'utilisateur (les 50 dernières, 12 mois au plus, sans date calculée ni position). |

### 3 bis. Anthropic (assistant IA)

| Composant | Detail |
|---|---|
| Service | API Claude (Anthropic), appelée uniquement par les fonctions `ai-identify` (photo) et `ai-text` (bilan du mois, note → fiche, recherche en langage naturel) |
| Sous-traitant | Anthropic, via Anthropic Ireland Ltd pour l'EEE (DPA intégré aux Commercial Terms) |
| Region | Pas de traitement limité à l'UE (`inference_geo` : `global` ou `us`) ; données stockées aux **États-Unis** |
| Donnees recues | Photo : photo réencodée (1 280 px max, sans EXIF ni GPS), mois, pays, département, groupe s'il a été choisi, habitat s'il est renseigné. Bilan : mois, totaux, répartition par groupe, noms des espèces les plus observées et des espèces nouvelles, totaux de l'année précédente. Note : le texte de la note tel qu'il est écrit (lieux et noms compris). Recherche : la phrase telle qu'elle est écrite (lieux et noms compris ; jamais d'observation ni de position). Aucun identifiant ni email. |
| Transfert hors UE | **Oui** — clauses contractuelles types de l'UE (modules 2 et 3) |
| Conservation | Effacement sous 30 jours ; jusqu'à 2 ans si un contrôle de sécurité signale la demande. Pas d'entraînement par défaut. |

Facultatif, sur consentement donné pour chaque fonctionnalité : voir le traitement 9 du [registre](registre-traitements.md).

---

## 4. Cloudflare Turnstile (anti-robots)

Le widget est chargé sur les formulaires d'authentification. Cloudflare reçoit notamment
l'IP et des signaux du navigateur et de connexion. Son infrastructure est mondiale :
aucune garantie de traitement exclusivement dans l'UE n'est présentée ici.
Le widget ne reçoit pas les observations ni les mots de passe de l'application.
Voir la [politique Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/) et
le traitement 8 du [registre](registre-traitements.md). La durée de validité du jeton
(5 minutes) ne constitue pas une durée de conservation garantie des données Cloudflare.

## Recapitulatif

| Service | Region | Donnees | Transfert hors UE |
|---|---|---|---|
| Cloudflare Turnstile | Mondial | IP et signaux techniques anti-robots | Possible |
| Supabase (BDD + Storage) | eu-central-1 (UE) | Observations, auth, photos, sons | Non |
| Supabase Edge Fn | eu-central-1 (UE) | JWT (ephemere), photo, chiffres du mois, texte d'une note ou phrase de recherche transmis à Anthropic | Non (la fonction elle-même) |
| Anthropic (assistant IA) | US (stockage) | Photo réencodée + contexte, chiffres du mois et noms d'espèces, texte d'une note ou phrase de recherche, sur consentement | **Oui** (clauses contractuelles types) |
| Vercel (CDN) | Global | Frontend public | Sans objet |
| Vercel Web Analytics | Non précisée par Vercel | Mesure d'audience (page, provenance, localisation approximative, appareil) | Possible |
| iNaturalist | US | Termes de recherche (non personnel) | Lecture seule, pas de donnee perso |
| GBIF | UE/Global | Termes de recherche (non personnel) | Lecture seule, pas de donnee perso |
| Wikipédia (Wikimedia Foundation) | US | Nom d'espece (fiche de l'espece) + IP | Lecture seule, pas de donnee perso |
| Nominatim | UE/Global | Coordonnees GPS (geocodage inverse), adresse tapee ou nom d'un lieu cite dans une phrase de recherche (geocodage direct) + IP | Geocodage (interet legitime ; service demande pour le lieu d'une recherche) |
| Open-Meteo | UE | Coordonnees GPS et date (meteo), coordonnees (altitude) | Non |

---

## Notes

- Les donnees personnelles sont hebergees dans l'UE (Supabase `eu-central-1`) : les traitements Cloudflare et les sauvegardes techniques
  suivent les conditions distinctes décrites dans le registre.
- Les appels iNaturalist / GBIF / Wikipédia / Nominatim / Open-Meteo sont en lecture seule (autocomplete, fiche d'espece, geocodage, meteo)
  et ne transmettent pas les observations de l'utilisateur.
- A reverifier si la region Supabase ou l'hebergeur frontend venait a changer.
