# Carte « La tour » : poids des objets et sources

La carte découpe le total exact d'une séance en objets (`CT_OBJ`, `mobile/src/data/carte-tirage.ts`, copié dans l'app web par `node dev/gen_cartetirage.mjs`). Un animal n'a pas un poids fixe : on prend une valeur ronde dans la fourchette d'un adulte. Relevé le 24/12/2026.

| Objet | Poids retenu | Ce que dit la source | Source |
|---|---|---|---|
| Baleine bleue | 100 000 kg | 72 à 135 t | https://en.wikipedia.org/wiki/Blue_whale |
| Éléphant d'Afrique (mâle) | 6 000 kg | 6 t en moyenne | https://en.wikipedia.org/wiki/List_of_heaviest_land_mammals |
| Hippopotame (mâle) | 1 500 kg | 1 480 à 1 546 kg en moyenne selon la source | https://en.wikipedia.org/wiki/Hippopotamus, https://ielc.libguides.com/sdzg/factsheets/hippopotamus/characteristics |
| Girafe (mâle) | 1 190 kg | 1 192 kg en moyenne (973 à 1 395) | https://ielc.libguides.com/sdzg/factsheets/giraffes/characteristics |
| Vache (Holstein) | 680 kg | 680 à 770 kg ; 636 kg dans une étude britannique | https://en.wikipedia.org/wiki/Holstein_Friesian, https://www.biorxiv.org/content/10.1101/270702v1.full.pdf |
| Piano à queue (de concert, 274 cm) | 480 kg | 480 kg | https://steinway.co.uk/pianos/grand-pianos/ |
| Lion (mâle) | 190 kg | 175 à 225 kg selon la région | https://en.wikipedia.org/wiki/Lion |
| Panda géant | 110 kg | 100 à 115 kg en moyenne | https://en.wikipedia.org/wiki/Giant_panda |
| Kangourou roux (mâle) | 60 kg | 55 à 90 kg | https://en.wikipedia.org/wiki/Red_kangaroo |
| Valise pleine | 23 kg | 23 kg au plus par valise en classe économique | https://wwws.airfrance.fr/information/legal/conditions-aba |
| Boule de bowling | 7 kg | 7,3 kg au plus | https://en.wikipedia.org/wiki/Bowling_ball |
| Chat | 4 kg | 4 à 5 kg | https://en.wikipedia.org/wiki/Cat |
| Litre d'eau (appoint, en kilos) | 1 kg | 1 litre d'eau pèse 1 kg | définition d'usage |
| Ballon de foot (appoint, en livres) | 1 lb | 410 à 450 g (1 lb = 454 g) | https://www.theifab.com/laws/latest/the-ball/ |

- **Total exact** : la somme des objets est toujours égale au total affiché, arrondi au kilo (ou à la livre). En livres, chaque poids est converti puis arrondi à la livre, et l'appoint se fait en ballons.
- **Petit total** : de 1 kg (« 1 litre d'eau ») à quelques dizaines, chats, boules de bowling et valises. **Très gros total** : éléphants puis baleines ; 5 sortes d'objets au plus.
- **Règle** : l'aide d'un exercice assisté et le poids du corps ne comptent pas.
- **Pour ajouter un objet** : une ligne ici avec sa source, une ligne dans `CT_OBJ` (du plus lourd au plus léger), puis relancer les tests.
