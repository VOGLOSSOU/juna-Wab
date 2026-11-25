# Police de Juna Eats

La police est Plus Jakarta Sans. Le site charge actuellement les graisses 400, 500, 600 et 700 via cette feuille Google Fonts :

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
```

Puis appliquer `font-family: 'Plus Jakarta Sans', sans-serif;`.

L'import doit se trouver avant les autres règles CSS. Charger ensuite `tokens/variables.css`.
La page `apercu.html` utilise cette même URL et nécessite Internet pour afficher la police exacte.
Les fichiers de police ne sont pas inclus : le dépôt web n'en contient pas.
Pour un hébergement local, récupérer la famille et sa licence auprès de sa distribution officielle, puis déclarer les fichiers avec `@font-face` et `font-display: swap`.
Le logo est une image : ne pas tenter de le recréer en texte avec cette police.
Certaines cartes utilisent `font-extrabold` (800), mais cette graisse n'est pas chargée dans le site actuel. Pour un rendu fidèle, garder les graisses chargées ; ajouter une véritable graisse 800 seulement comme évolution explicite.
