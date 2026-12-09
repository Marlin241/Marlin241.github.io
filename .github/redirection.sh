#!/usr/bin/env bash
# Génère une page de redirection pour chaque page du site, vers la nouvelle adresse.
set -euo pipefail
NOUVELLE="https://rolandmombo.vercel.app"
SORTIE="$1"

page() { # $1 = fichier à créer, $2 = chemin de destination
  mkdir -p "$(dirname "$SORTIE/$1")"
  cat > "$SORTIE/$1" <<HTML
<!doctype html>
<meta charset="utf-8">
<title>Le portfolio a déménagé</title>
<link rel="canonical" href="$NOUVELLE/$2">
<script>location.replace("$NOUVELLE/$2" + location.search + location.hash)</script>
<meta http-equiv="refresh" content="1; url=$NOUVELLE/$2">
<p><a href="$NOUVELLE/$2">Le portfolio a déménagé : $NOUVELLE</a></p>
HTML
}

for f in index.html en/index.html projets/*.html en/projets/*.html; do
  page "$f" "${f%index.html}"
done
page 404.html ""
# Les liens directs vers le CV continuent de fonctionner
cp cv-guy-roland-mombo-ndinga.pdf cv-guy-roland-mombo-ndinga-en.pdf "$SORTIE/"
