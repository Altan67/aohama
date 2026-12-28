# Aohama — Deux gares en WebGL

[![Tests](https://github.com/Altan67/aohama/actions/workflows/tests.yml/badge.svg)](https://github.com/Altan67/aohama/actions/workflows/tests.yml) · **[Essayer en ligne](https://altan-depeli-portfolio.netlify.app/aohama/)** · [Portfolio](https://altan-depeli-portfolio.netlify.app/v2/#projet-aohama)

**Monter, voyager, descendre.** Le [cycle du train](journey.js), les [déplacements à pied](walk.js) et les [flux des passagers](commute.js) partagent l’état des portes. Les [tests](tests/) exercent la logique du trajet indépendamment du rendu Three.js. Projet personnel d’Altan Depeli, réalisé avec l’assistance de l’IA.

![Le quai de la gare d’Aohama au coucher du soleil](https://raw.githubusercontent.com/Altan67/aohama/main/images/aohama.webp)

Un voyage entre deux gares imaginaires de la côte japonaise, au coucher du soleil et pendant les feux d’artifice. L’idée de parcourir un quai en vue subjective vient de [Tokyo Platform de Norio](https://norio.github.io/tokyo-platform/). Le décor, le train, les panneaux et les variations de lumière sont propres à Aohama. L’expérience utilise Three.js r188, fourni avec sa [licence MIT](three-license.txt). Aucun fichier de la gare de Kōenji n’est nécessaire.

## Lancer

Depuis le dépôt avec Node.js 24, sans installation de dépendances, lancer `npm test` puis `npm start`. Ouvrir [la visite](http://127.0.0.1:8080/) dans un navigateur compatible WebGL 2. Essayer aussi [le trajet depuis la fenêtre](http://127.0.0.1:8080/?vue=fenetre). Les ressources graphiques sont fournies avec le dépôt. [Crédits](credits.txt).

Avec le portfolio, exécuter `npm run dev` à la racine puis ouvrir [la gare](http://localhost:5173/aohama/).

Avec l’archive, extraire tout le contenu puis lancer `python3 -m http.server 8000 --bind 127.0.0.1` dans le dossier contenant `aohama`, `fonts` et `images`. Ouvrir [Aohama](http://127.0.0.1:8000/aohama/), [l’arrêt du train](http://127.0.0.1:8000/aohama/?vue=portes), [l’embarquement](http://127.0.0.1:8000/aohama/?vue=trajet), [la première voiture](http://127.0.0.1:8000/aohama/?vue=rame), [la vue depuis la fenêtre](http://127.0.0.1:8000/aohama/?vue=fenetre), [le port de Minami](http://127.0.0.1:8000/aohama/?gare=minami&vue=baie), [la pluie sur le quai](http://127.0.0.1:8000/aohama/?vue=gare&heure=nuit&meteo=pluie) ou [les feux sur la baie](http://127.0.0.1:8000/aohama/?vue=baie&heure=nuit). Utiliser un navigateur compatible WebGL 2. Les polices, textures et modules sont fournis pour une visite hors connexion.

La visite commence avec le freinage du train. Le mode de réduction des animations présente la rame déjà arrêtée. À quai, les six portillons et les portes des deux voitures coulissent ensemble. Les passagers à bord descendent en premier. Les neuf voyageurs qui attendent sur le quai montent ensuite. Les sept arrivants empruntent deux sorties côté ville. Le visiteur peut traverser les portes ouvertes et se déplacer dans la voiture de son choix. Les cabines et la porte entre les voitures restent fermées.

## Voyager

1. Rejoindre une porte ouverte à pied ou appuyer sur E ou sur « Monter à bord ». Le guidage laisse descendre les arrivants avant de rejoindre les autres passagers. Si la rame est déjà partie, « Prochain train » fait avancer le temps jusqu’à l’arrivée suivante.
2. À bord, demander la descente avec E ou le bouton du train. La demande peut être annulée. La marche reprend la main sur le déplacement guidé et la rotation de la vue interrompt le panoramique.
3. Le trajet dure 49 secondes après les 18 secondes d’arrêt. La touche N ou le bouton d’avance rapide permet de passer directement à l’approche du quai. Les deux voitures restent sur la même ligne.
4. Si aucune descente n’a été demandée, traverser une porte ouverte à pied ou choisir « Descendre » à l’arrivée. En restant dans la rame, on repart vers Aohama. Un visiteur resté sur le quai voit arriver la rame suivante sans changer de gare.

## Commandes

- Marcher avec ZQSD, WASD ou les flèches. Maintenir Maj pour courir ou C pour s’accroupir.
- Orienter la vue en glissant la souris ou avec I J K L. Zoomer avec la molette ou les touches + et −.
- Sur écran tactile, déplacer le joystick, glisser pour regarder et pincer pour zoomer.
- T alterne entre 18 h 42 et 20 h 15. V parcourt les quatre points de vue sur le quai. Dans la rame, V oriente la vue vers l’allée, la mer et les portes. La vue sur la mer resserre le cadrage. Pendant le trajet guidé, le regard se rapproche de la vitre. Marcher ou tourner la tête rend la main. R revient au premier quai et remet le train à l’arrêt.
- B rejoue l’arrêt depuis la première porte. Sur un écran tactile, ouvrir l’aide et choisir « Revoir l’arrêt du train ». Cette commande relance la scène en conservant l’heure et la météo.
- G ou le bouton nuage active la pluie. Elle se combine avec les deux heures. Les feux d’artifice reprennent lorsque le ciel se dégage.
- P enregistre la vue sans interface en PNG. H ou deux appuis rapides masquent et réaffichent les commandes.
- M active le son de la baie, de la rame, des pas et de la pluie. Espace suspend le temps. En mode de réduction des animations, le bouton de lecture lance la scène.

## Lumière et matières

<p>
  <a href="https://altan-depeli-portfolio.netlify.app/aohama/?vue=baie"><img width="49%" src="https://raw.githubusercontent.com/Altan67/aohama/main/images/aohama-baie.webp" alt="La baie au coucher du soleil, vue depuis le quai"></a>
  <a href="https://altan-depeli-portfolio.netlify.app/aohama/?vue=gare&amp;heure=nuit&amp;meteo=pluie"><img width="49%" src="https://raw.githubusercontent.com/Altan67/aohama/main/images/aohama-pluie.webp" alt="Les reflets des enseignes sur les dalles mouillées de la gare"></a>
</p>

- Dans [la baie](https://altan-depeli-portfolio.netlify.app/aohama/?vue=baie), le bateau de pêche et les quatre voiliers suivent les mêmes vagues que la surface de l’eau. Les hauteurs à la proue, à la poupe et sur les côtés déterminent le tangage et le roulis. La carte du rivage guide l’écume autour des rochers.
- Dans [la rame](https://altan-depeli-portfolio.netlify.app/aohama/?vue=rame), les ombres suivent le train. Les ouvertures des fenêtres découpent les rayons qui éclairent les vêtements et les sièges. Les reflets des tubes du plafond glissent sur les barres en métal poli.
- Depuis [la fenêtre sous la pluie](https://altan-depeli-portfolio.netlify.app/aohama/?vue=fenetre&meteo=pluie), les gouttes déforment le paysage et le reflet intérieur. La profondeur de la scène empêche la réfraction de déformer les voyageurs placés devant la vitre.
- Sur [le quai de nuit](https://altan-depeli-portfolio.netlify.app/aohama/?heure=nuit&meteo=pluie), les phares éclairent la pluie. Les flaques reflètent les panneaux avec une netteté qui varie selon la rugosité des dalles.

Sur ordinateur, si la carte graphique accepte les textures de rendu à virgule flottante avec anticrénelage, le moteur conserve les intensités lumineuses au-delà du blanc jusqu’à la dernière passe. Il diffuse les hautes lumières à quatre résolutions avant de comprimer les valeurs pour l’écran. Sur écran tactile, il utilise trois résolutions et conserve les reflets des gouttes sans calculer la réfraction du paysage ni les rayons volumétriques du soleil.

## Sources

`app.js` relie les commandes, la caméra et l’export. `walk.js` calcule le trajet et les collisions en mètres. `station.js`, `seaside.js` et `train.js` décrivent les formes assemblées par `geometry.js`. `scene.js` gère les ombres, les reflets du quai dans les vitres, du train sur les dalles et des voiliers sur la baie, ainsi que les oiseaux et les particules des feux. Le module `materials.js` décrit les surfaces et les vitres. Le module `optics.js` traite les ombres de contact, les halos lumineux et le faisceau du phare. Les ombres indirectes sont calculées à résolution réduite puis filtrées en fonction de la profondeur. Le module `weather.js` dessine les gouttes et partage les limites du toit avec `sound.js`. Les sons sont synthétisés localement à la demande. Les pas des voyageurs sont répartis à gauche et à droite selon la position du visiteur.

`landscape.js` construit les crêtes, les ravines du volcan et les falaises des deux entrées du tunnel. `grove.js` dessine les silhouettes des aiguilles, du feuillage et des branches. `inlet.js` situe les hameaux de pêcheurs, le torii, le sanctuaire et le bateau. `geometry.js` répartit les triangles par secteur sans copier les sommets. Les secteurs invisibles restent hors du rendu, y compris dans les reflets.

`atmosphere.js` calcule la couleur du ciel, les couches de brume, la neige et la houle. À chaque changement de gare, une caméra verticale enregistre la partie immergée du relief. Les différents niveaux de résolution de cette carte servent à situer l’écume et les hauts-fonds. Une seconde vue, prise dans l’axe du soleil, sert à ombrer les rives. Le trajet elliptique de la barque et le sillage suivent la même horloge.

`journey.js` suit le visiteur sur le quai, au franchissement de la marche et dans la rame. Les 555 m de voie sont mesurés dans un repère continu. Dans le tunnel, la gare d’arrivée devient l’origine sans changer la place du visiteur ou de ses voisins dans la voiture. `line.js` construit le tunnel, le viaduc, le port et la grande roue. Les poignées suspendues réagissent aux accélérations et au freinage. Les reflets des fenêtres sont calculés depuis le côté opposé de la vitre. Le son de la baie est atténué à la fermeture des portes.

Dans `commute.js`, les six entrées reprennent les positions des portes de `walk.js`. Les trajectoires suivent la même horloge que le train. Les appuis se font de part et d’autre de la marche. `tailor.js` crée les volumes des personnages, des vêtements et des accessoires. `passengers.js` anime un squelette de quinze articulations par personne et partage la pose entre la vue principale, les ombres et les reflets. Les voyageurs assis dans la rame se déplacent avec elle.

`signs.webp` et `minami.webp` regroupent les inscriptions et affiches des deux gares. Pour les redessiner, servir le dossier extrait en local sur une machine disposant d’une police japonaise. Dans le navigateur, importer `artwork` depuis `./artwork.js`. Appeler `artwork(false)` pour Aohama et `artwork(true)` pour Minami, puis exporter chaque canevas de 2048 × 3072 en WebP. Le fichier `three.js` est une distribution locale minifiée de la bibliothèque, conservée avec son avis de licence.

Les [crédits](credits.txt) indiquent les auteurs du ciel et des textures de Poly Haven. Pour les dalles, le gravier, le bois et les traces d’usure, le canal vert contient la luminosité de la surface. Les canaux rouge et bleu contiennent les deux composantes du relief qui orientent les reflets.

Les tests ne demandent aucun téléchargement. Depuis le dossier contenant ce guide, exécuter `npm test` avec Node.js 20 ou plus.
