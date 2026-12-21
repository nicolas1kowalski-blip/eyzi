#!/usr/bin/env bash
# Copie une version d'Eyzi du dépôt du code vers le dépôt PUBLIC des versions : tous ses
# fichiers sauf le paquet du Microsoft Store, avec le même statut (test ou prod).
# Si elle y est déjà, on ne recopie rien : on remet seulement son statut d'aplomb.
#
# Usage : copie-version.sh v2026.12.20.322
# Il faut : CODE_TOKEN (lecture du dépôt du code), VERSIONS_TOKEN (écriture dans le dépôt
# des versions), DEPOT_VERSIONS (ex. nicolas1kowalski-blip/eyzi-versions), GITHUB_REPOSITORY.
set -euo pipefail
TAG="$1"
PRE=$(GH_TOKEN="$CODE_TOKEN" gh release view "$TAG" --repo "$GITHUB_REPOSITORY" --json isPrerelease --jq .isPrerelease)
if GH_TOKEN="$VERSIONS_TOKEN" gh release view "$TAG" --repo "$DEPOT_VERSIONS" >/dev/null 2>&1; then
  echo "$TAG est déjà dans $DEPOT_VERSIONS"
else
  BODY=$(GH_TOKEN="$CODE_TOKEN" gh release view "$TAG" --repo "$GITHUB_REPOSITORY" --json body --jq .body)
  DIR=$(mktemp -d)
  GH_TOKEN="$CODE_TOKEN" gh release download "$TAG" --repo "$GITHUB_REPOSITORY" --dir "$DIR"
  rm -f "$DIR"/*.msix
  echo "Copie de $TAG : $(ls "$DIR" | wc -l) fichiers, $(du -sh "$DIR" | cut -f1)"
  # D'abord en version test : elle ne devient prod qu'une fois tous ses fichiers en place.
  GH_TOKEN="$VERSIONS_TOKEN" gh release create "$TAG" "$DIR"/* --repo "$DEPOT_VERSIONS" \
    --title "Eyzi ${TAG#v}" --notes "$BODY" --prerelease
  rm -rf "$DIR"
fi
if [ "$PRE" = "false" ]; then
  GH_TOKEN="$VERSIONS_TOKEN" gh release edit "$TAG" --repo "$DEPOT_VERSIONS" --prerelease=false --latest
  echo "$TAG est en prod dans $DEPOT_VERSIONS"
fi
