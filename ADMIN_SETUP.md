# Configuration du CMS SKY LIVE

Le site utilise un seul compte administrateur. La connexion au CMS se fait sur `login.html`.

## Variables Netlify obligatoires

- `ADMIN_USERNAME` : identifiant unique de l’administrateur.
- `ADMIN_PASSWORD` : mot de passe administrateur stocké dans les variables Netlify.

## Base de production et persistance

Le CMS doit utiliser une base Netlify persistante attachée au même site Netlify que le déploiement. Dans les variables d’environnement de production, configurez la chaîne fournie par Netlify sous `NETLIFY_DATABASE_CONNECTION_STRING` (ou conservez la variable automatiquement fournie par Netlify). Ne remplacez pas cette valeur par une URL de base locale ou de prévisualisation.

Après configuration, ouvrez `/api/admin/health` connecté à l’administration. La réponse doit indiquer `ok: true`. Si elle retourne une erreur 503, aucune modification ne doit être considérée comme sauvegardée : vérifiez le site Netlify, la base attachée, le contexte `Production` et les variables d’environnement, puis redéployez.

Les déploiements ne recréent pas les données : la création du schéma et le seed sont idempotents (`IF NOT EXISTS` et `ON CONFLICT DO NOTHING`). Les images utilisent également le store Netlify Blobs persistant `skylive-media`.

Ne jamais enregistrer le mot de passe dans le dépôt. Même avec cette configuration simplifiée, utilisez un mot de passe différent de celui de vos autres comptes.

## Messages et candidatures

Pour consulter les soumissions Netlify Forms dans le CMS :

- `NETLIFY_SITE_ID` : identifiant du site Netlify.
- `NETLIFY_ACCESS_TOKEN` : jeton personnel Netlify conservé côté serveur.

Sans ces deux variables, le reste du CMS fonctionne et les rubriques Messages/Candidatures affichent une aide de configuration.

## Développement local

Utiliser Node.js 20.6 ou une version plus récente. La base locale est initialisée automatiquement au premier appel de l’API. Lancer le projet avec Netlify Dev afin de disposer des Functions, de Netlify Database et du bac à sable Netlify Blobs :

```powershell
npx netlify dev
```

Les tables et contenus initiaux sont créés de façon idempotente. Les pages publiques conservent leur contenu HTML actuel si l’API est indisponible.

Après configuration, la connexion se fait uniquement sur `login.html`. Les anciennes adresses d’administration redirigent vers le CMS.

## Images

La médiathèque accepte JPEG, PNG et WebP jusqu’à 5 Mo. Chaque image exige un texte alternatif. Les fichiers sont stockés dans le store Netlify Blobs `skylive-media`.
