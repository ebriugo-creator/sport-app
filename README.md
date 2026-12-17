# Cardio Maison

Application web (PWA) d'entraînement à la maison, sans matériel, de 10 à 30 minutes.

## Briques d'objectif

On coche une ou plusieurs briques : **Ventre**, **Haut du corps**, **Bas du corps** (fessiers, jambes). **Complet** coche les trois et ajoute du cardio. Avec plusieurs briques, les exercices sont alternés (un cardio, puis la catégorie principale de chaque brique). Le dernier choix est mémorisé.

## Exercices à deux côtés

Les exercices marqués `sides` dans `index.html` (gainage latéral, pont sur une jambe, ruades) se font des deux côtés pendant le temps d'effort : bip et message « Change de côté ! » à mi-temps, animation inversée. « Passer » envoie d'abord au 2e côté.

## Conseils

Chaque exercice a un conseil (`tip`) affiché pendant la préparation, le repos et l'effort. L'accueil propose un conseil lié aux briques choisies (toucher pour en voir un autre), et l'écran de fin un conseil de récupération.

## Fichiers

- `index.html` — toute l'application (écrans, exercices, minuteur, suivi).
- `mannequin3d.js` — animations 3D des exercices (fichier généré, ne pas modifier à la main).
- `src/anims.js` — les poses clés de chaque exercice (c'est ici qu'on ajuste une animation).
- `src/mannequin3d.js` — le moteur 3D (mannequin, caméra, contact au sol).

## Modifier une animation

1. Ajuster les angles dans `src/anims.js` (la légende des paramètres est en haut du fichier). Une animation peut être jouée en miroir (`Ex3D.show(el, clé, couleur, true)`).
2. Regénérer le fichier : `npm install` (une fois) puis `npm run build`.
3. Commiter `src/` **et** `mannequin3d.js`.

Si le téléphone ne gère pas la 3D (WebGL), l'app affiche automatiquement les anciens dessins.

## Mode « Réveil en douceur »

Retire les exercices à sauts ou à impact (jumping jacks, burpees, montées de genoux, squats sautés…), ajoute des exercices doux (jacks sans saut, marche genoux levés, squats, fentes arrière, genou-coude debout, rotations du buste) et passe en intensité « Doux ».
