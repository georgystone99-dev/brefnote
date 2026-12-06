# ETAPES.md — Checklist MVP gratuit de Brefnote

Étapes progressives pour coder le MVP gratuit (Phase 1) de Brefnote, en suivant la stack 100 % gratuite définie dans le PLAN.md.

- [x] **Mise en place du squelette du projet** — Initialisation du dépôt, structure du backend FastAPI et du frontend React + Vite, installation des dépendances, création de la base SQLite.

- [x] **Backend — Import audio** — Mise en place de l'endpoint FastAPI d'upload, du stockage du fichier audio et de la persistance en base.

- [x] **Backend — Transcription (STT)** — Intégration du service de transcription (faster-whisper en local ou Groq Whisper) et endpoint de génération du transcript horodaté.

- [x] **Backend — Résumé (LLM)** — Intégration du service LLM (Groq / Gemini / Ollama) et endpoint de génération du résumé structuré : points clés, décisions, action items.

- [x] **Backend — Export PDF** — Implémentation de la génération du compte-rendu PDF (ReportLab / WeasyPrint / fpdf2) et endpoint d'export.

- [ ] **Frontend — Upload et affichage** — Création de la page d'upload audio, de l'affichage du transcript et de la visualisation du résumé.

- [ ] **Frontend — Export PDF et intégration complète** — Ajout du bouton d'export PDF et connexion du flux complet : upload → transcription → résumé → PDF.
