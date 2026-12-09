# TERMINUS

Le launcher de mes apps, façon Steam. Bibliothèque à gauche, page de l'app à droite, bouton **LANCER** : l'app s'ouvre dans la fenêtre de TERMINUS, sous une barre « ← Bibliothèque ».

Version **0.1.0** (M1). Apps : NEXUS, OPTIMUS (en construction).

---

## Fabriquer l'installeur avec GitHub (une seule fois)

Rien à installer sur ton PC : GitHub compile TERMINUS sur une de ses machines Windows.

### 1. Créer le dépôt

1. Sur github.com, en haut à droite : **+** → **New repository**.
2. Nom : `terminus`. Choisis **Private**. Ne coche rien d'autre. **Create repository**.

### 2. Déposer le code

1. Décompresse `terminus-m1.zip` sur ton PC.
2. Sur la page du dépôt vide, clique le lien **uploading an existing file**.
3. Ouvre le dossier `terminus` décompressé, sélectionne **tout son contenu** (Ctrl+A) et glisse-le dans la page GitHub.
4. Attends la fin du chargement, puis **Commit changes** en bas.
5. Vérifie que le dépôt contient bien le dossier `.github` (avec `workflows/build.yml` dedans). S'il manque : **Add file** → **Create new file**, nom `.github/workflows/build.yml`, colle le contenu du fichier `build.yml` du zip, **Commit changes**.

### 3. Lancer la fabrication

1. Onglet **Actions** du dépôt. Si GitHub demande d'activer les workflows, accepte.
2. À gauche : **Fabriquer TERMINUS** → bouton **Run workflow** → **Run workflow**.
3. Compte 10 à 15 minutes la première fois (moins ensuite). Coche verte = terminé.

### 4. Télécharger et installer

1. Page d'accueil du dépôt, à droite : **Releases** → **TERMINUS 0.1.0**.
2. Télécharge `TERMINUS_0.1.0_x64-setup.exe` et double-clique dessus.
3. Windows affiche « Windows a protégé votre ordinateur » (TERMINUS n'est pas signé, ça coûterait de l'argent) : **Informations complémentaires** → **Exécuter quand même**.
4. L'installation ne demande pas de droits administrateur. TERMINUS apparaît dans le menu Démarrer.

### 5. Premier lancement

1. Choisis NEXUS, clique **LANCER**.
2. TERMINUS demande l'adresse de NEXUS : ouvre NEXUS dans ton navigateur comme d'habitude, copie l'adresse de la barre du haut (elle finit par `.pages.dev`), colle-la, **Enregistrer et lancer**.
3. Connecte-toi une fois (mehdib) : TERMINUS garde la session.

L'adresse se change à tout moment avec **Réglages** sur la page de l'app.

---

## Sortir une nouvelle version

1. Dans `src-tauri/tauri.conf.json`, augmente `"version"` (par exemple `0.1.0` → `0.2.0`), et pareil dans `package.json`.
2. Onglet **Actions** → **Fabriquer TERMINUS** → **Run workflow**.
3. Télécharge le nouvel installeur dans **Releases** et installe-le par-dessus : tes adresses et tes sessions sont gardées.

Une mise à jour de NEXUS ou d'OPTIMUS n'a **pas** besoin d'une nouvelle version de TERMINUS : il ouvre toujours leur version en ligne.

---

## Comment c'est fait

- **Tauri 2** (Rust + WebView2), installeur NSIS de quelques Mo.
- Une fenêtre, deux vues web :
  - `library` : la bibliothèque (React + Vite + TypeScript, dossier `src/`). Toute la fenêtre quand aucune app n'est ouverte, réduite à la barre de 44 px sinon.
  - `app-N` : l'app lancée, chargée depuis son adresse, sous la barre. Elle n'a **aucun droit** sur TERMINUS (`src-tauri/capabilities/default.json`).
- Pas d'iframe : les cookies de connexion des apps y seraient des cookies tiers. Chaque app garde ses cookies et son stockage dans le dossier de données de TERMINUS.
- Un lien vers un autre site (CarrierWeb, Cloudflare…) s'ouvre dans le navigateur de Windows.
- Adresses des apps et dernière app choisie : stockage local de la bibliothèque.
- Code Rust : `src-tauri/src/lib.rs` (commandes `open_app`, `close_app`, `reload_app`).

### Développer sur un PC (facultatif)

Node 22, Rust stable, puis `npm install` et `npm run tauri dev`.
