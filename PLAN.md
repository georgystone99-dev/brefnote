# PLAN.md — Cahier des charges de Brefnote

## 1. Contexte et objectifs

**Brefnote** est une application qui permet d'analyser des fichiers audios, de créer des résumés et de générer des fichiers PDF (comptes-rendus, minutes, synthèses).

**Problème visé :** les conversations orales (réunions, entretiens, appels clients, conférences, focus groups) ne sont pas structurées. Le temps passe, les décisions se perdent, les action items ne sont pas suivis, les comptes-rendus doivent être re-saisis à la main.

**Objectifs :**
1. Permettre l'import d'un fichier audio (ou d'un lien) ;
2. Produire une transcription (speech-to-text) ;
3. Générer un résumé (points clés, décisions, action items) ;
4. Exporter un compte-rendu professionnel au format **PDF**.

**Référence d'analyse :** l'application **Meeting.ai** (agent IA « Memo », note-taker + agent de travail), analysée via l'agent Reach et la documentation officielle (meeting.ai).

---

## 2. Analyse de référence : Meeting.ai

### 2.1 Positionnement

Meeting.ai se décrit comme *The AI that works before, during, and after your meeting* : un agent IA pour le travail, construit sur les réunions. Son agent s'appelle **Memo**.

Fonction : **AI meeting assistant** et **AI agent for work**.

### 2.2 Capacités identifiées (flux avant / pendant / après)

**Avant la réunion**
- Rédaction de slide decks prêts à présenter (talking points) ;
- Brief de recherche sourcé (entreprise, personnes, sujet) ;
- Rappel des décisions / questions ouvertes / travail inachevé.

**Pendant la réunion**
- Meeting Bot rejoignant Zoom, Google Meet, Microsoft Teams (et Webex selon les stores) ;
- Enregistrement en personne (app mobile / web) ;
- Upload audio/vidéo, liens YouTube ;
- Transcription avec **Voice Match** (identification des intervenants) ;
- Décisions et action items remontés en direct.

**Après la réunion**
- Transcript complet, résumé IA, Visual Note ;
- Décisions, owners, deadlines, next steps ;
- Livrables : PowerPoint (.pptx), Excel (.xlsx), **PDF**, documents, audio briefs, visual notes, markdown ;
- Mémoire agent (Memo) : priorités, compromis, décisions, personnes, fichiers ;
- Questions/réponses sur l'historique des réunions avec source.

### 2.3 Faits clés relevés (via Agent Reach + docs)

| Aspect | Constat |
|---|---|
| Adoption | 700 000+ professionnels ; note 4.8/15 000+ avis |
| Transcription | 30+ langues, précision ~95 %, auto-détection, diarization |
| Interfaces | Web, iOS, Android, desktop ; 14 langues |
| Entrées | Bot, enregistrement in-person, upload, YouTube |
| Sorties | .pptx, .xlsx, **.pdf**, audio briefs, visual notes, markdown |
| Agent | Ordinateur cloud privé, tâches multi-étapes en arrière-plan, résultats livrés |
| Mémoire | Soul / Memory / You + mémoire meeting |
| Pricing | Gratuit au départ (credits : « first meeting free », ~5h de credits), plans Intern / Manager / Director, devise « Coins » |
| Confidentialité | Chiffrement, pas de training sur les contenus, export/suppression, SOC 2 / ISO 27001, pas de revente |
| API | Pas d'API publique aujourd'hui ; MCP hébergé + CLI `memo` |

### 2.4 Leçons clés pour Brefnote
1. Le noyau produit est : **upload → transcription → résumé → action items → export PDF**.
2. Le transcript est la **source de vérité** ; le résumé peut errer → revue humaine.
3. L'agent qui exécute le travail (délègue une tâche, reçoit un livrable fini) est un différenciateur fort.
4. La mémoire contextuelle (décisions passées) est essentielle à la valeur.

---

## 3. Cahier des charges fonctionnel

### 3.1 Objectifs fonctionnels

- Importer un enregistrement audio/vidéo ;
- Obtenir une transcription fiable et horodatée ;
- Obtenir un résumé structuré (décisions, action items, owners, deadlines) ;
- Générer un **PDF** exploitable (compte-rendu / minutes).

### 3.2 Périmètre fonctionnel — MVP (Phase 1)

| ID | Fonctionnalité | Description | Priorité |
|---|---|---|---|
| F-01 | Import | Fichier audio (MP3, WAV, MP4, MOV…) ou lien (YouTube) | Must |
| F-02 | Transcription | STT : horodatage, détection langue, diarization speaker | Must |
| F-03 | Résumé | Résumé + points clés + décisions + action items (owner/deadline) | Must |
| F-04 | Export PDF | Génération d'un compte-rendu PDF propre | Must |
| F-05 | Historique | Liste des analyses passées (local / serveur) | Should |

### 3.3 Fonctionnalités futures (Phase 2+)
- Délégation agent : transformer la réunion en deck, email de follow-up, spreadsheet ;
- Audio briefs, visual notes ;
- Questions/réponses sur l'historique avec source ;
- Multilingues UI.

### 3.4 Exigences non fonctionnelles
- **Précision** : transcription ≥ ~95 % (objectif) ; résumé généré à partir du transcript ;
- **Confidentialité** : pas d'usage des contenus pour l'entraînement de modèles publics ; export/suppression des données ;
- **Latence** : file d'attente (job) pour grosses transcriptions ;
- **Sécurité** : accès utilisateurs, partage par lien optionnel.

---

## 4. Architecture cible

### 4.1 Diagramme

```mermaid
flowchart LR
    U[Utilisateur] --> F[Frontend React/Vite]
    F -->|upload audio| B[API Backend FastAPI]
    B -->|job STT| S[Service STT<br/>faster-whisper / Groq Whisper]
    S --> T[Transcript horodaté]
    B -->|job LLM| L[Service LLM<br/>Groq / Gemini / Ollama]
    L --> N[Notes structurées<br/>résumé / décisions / actions]
    N --> G[Génération PDF<br/>ReportLab / WeasyPrint]
    G --> S2[Stockage PDF]
    B --> DB[(BDD<br/>SQLite / Supabase)]
    T --> DB
```

### 4.2 Composants
1. **Frontend** : SPA React + TypeScript — interface d'upload, lecture transcript, visualisation notes, export PDF.
2. **Backend API** : FastAPI (Python) — orchestration, validation, persistance.
3. **Service STT** : `faster-whisper` (local, CPU) ou Groq Whisper (API).
4. **Service LLM** : Groq / Google Gemini / Ollama (Llama 3) — extraction structurée.
5. **Génération PDF** : ReportLab / WeasyPrint / fpdf2 (open source).
6. **Base de données** : SQLite (MVP) / Supabase Postgres.
7. **Stockage** : disque local (MVP) / S3-compatible.

### 4.3 Pipeline de traitement
1. Upload → stockage (local / S3) ;
2. Job STT → transcript (horodaté, diarization) ;
3. Job LLM → JSON structuré (résumé, décisions, action items) ;
4. Génération PDF → persistance → retour à l'utilisateur.

---

## 5. Prérequis

### 5.1 Prérequis techniques
- Environnement : Python 3.11+ (backend), Node 20+ (frontend) ;
- Outils : ffmpeg, yt-dlp (liens YouTube) ;
- Clés API : fournisseur LLM (Groq / Gemini / OpenAI…), fournisseur STT si API (Groq / OpenAI) ;
- Ressources : STT local CPU (RAM ~2-4 Go pour Whisper), GPU optionnel ; quotas API LLM/STT.

### 5.2 Prérequis organisationnels et juridiques
- Consentement des participants (enregistrement / comptes-rendus) selon législation locale ;
- Conformité RGPD (droit à l'effacement, registre des traitements) ;
- Hébergement des données (local / UE) ;
- Mentions légales, CGU, politique de confidentialité.

---

## 6. Stack technique — 100 % gratuite

| Couche | Solution | Hébergement / service | Statut |
|---|---|---|---|
| Frontend | React + Vite + TypeScript | Vercel / Netlify / GitHub Pages | **Gratuit** |
| Backend API | FastAPI + Uvicorn | Render (free) / Railway / Fly.io | **Gratuit** |
| STT | faster-whisper (local, CPU) — ou Groq Whisper | Local / Groq free tier | **Gratuit** |
| LLM | Groq (free tier) — ou Ollama + Llama 3 (local) | Groq free / local | **Gratuit** |
| Mémoire / embeddings | sentence-transformers + ChromaDB (local) | Local | **Gratuit** |
| PDF | ReportLab / WeasyPrint / fpdf2 | Local | **Gratuit** (open source) |
| Base de données | SQLite (MVP) — Supabase Postgres (free) | SQLite local / Supabase | **Gratuit** |
| Stockage | Local (MVP) — Supabase Storage / Cloudflare R2 (free) | Local / S3 | **Gratuit** |
| Authentification | JWT maison (bcrypt) — ou Firebase Auth (free) | — / Firebase | **Gratuit** |
| Email partage/export | Resend (free 3k/mois) / SendGrid (free 100/jour) | — | **Gratuit** |
| CI/CD | GitHub Actions | GitHub | **Gratuit** |
| Monitoring | Sentry (free OSS) | — | **Gratuit** |

**Remarques stack 100 % gratuite :**
- Composants **open source auto-hébergés** (faster-whisper, Ollama, ChromaDB, ReportLab, SQLite) → coût nul, self-hostable ;
- Services en **free tier** : Vercel/Netlify (frontend), Render (backend), Supabase (DB + storage), Groq (LLM/STT free), Resend/SendGrid (email), GitHub Actions (CI) ;
- MVP totalement local (frontend + backend + STT + LLM + PDF + SQLite) → **100 % gratuit sans service tiers** ;
- Les free tiers (Vercel, Render, Groq, Supabase…) peuvent évoluer ; prévoir un budget de secours ou un passage self-hosted.

---

## 7. Planning suggéré

- **Phase 0 — POC** : transcription (faster-whisper) + résumé LLM + affichage console.
- **Phase 1 — MVP** : upload, pipeline complet, export PDF, historique.
- **Phase 2 — V2** : agent de délégation, memory/embeddings, multilingues, partage.

---

## 8. Risques et arbitrages

- **Coût LLM/STT** : quotas Groq/Gemini → privilégier Groq free tier ou modèles locaux (Ollama) en phase MVP ;
- **Précision transcription** : audio clair recommandé ; diarization locale (Whisper) ou API ;
- **Confidentialité** : pas de training sur données utilisateurs ; hébergement conforme ;
- **Complexité agent** : l'agent « qui fait le travail » est différé au V2.

---

*Document rédigé à partir de l'analyse de Meeting.ai via l'agent Reach, complétée par la documentation officielle de l'application.*
