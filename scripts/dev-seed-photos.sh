#!/usr/bin/env bash
# Local development only: fills the album with stock photos from picsum.photos so the
# gallery, admin and public gallery can be tried out. Uploads through the real API,
# approves everything, marks a few as public and adds some captions.
#
#   ADMIN_PASSWORD=… ALBUM_PASSWORD=… scripts/dev-seed-photos.sh     # local site at http://localhost:8080/wedding
#
# Never point this at the live site.
set -euo pipefail

BASE="${BASE:-http://localhost:8080/wedding}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
case "$BASE" in http://localhost*|http://127.0.0.1*) ;; *) echo "Refusing: $BASE is not local." >&2; exit 1 ;; esac

: "${ADMIN_PASSWORD:?set ADMIN_PASSWORD to a local admin password}" "${ALBUM_PASSWORD:?set ALBUM_PASSWORD to the local album password}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

curl -fsS -c "$WORK/guest" -o /dev/null -d "password=$ALBUM_PASSWORD" "$BASE/album/login"
curl -fsS -c "$WORK/admin" -o /dev/null -d "password=$ADMIN_PASSWORD" "$BASE/admin/login"

# width x height, who uploads it
photos=(
  "1200x1600 Ania" "1600x1067 Marek" "1200x1200 Linh" "1067x1600 Ewa"
  "1600x900 Minh" "1200x1500 Kasia" "1600x1200 Hoa" "1000x1500 Piotr"
  "1600x1067 Jakub" "1200x1600 Thảo" "1500x1000 Agnieszka" "1200x1200 Quang"
  "1600x1200 @admin" "1067x1600 @admin" "1600x1067 @admin" "1200x1500 @admin"
)

i=0
for entry in "${photos[@]}"; do
  size="${entry%% *}"; who="${entry#* }"; w="${size%x*}"; h="${size#*x}"
  i=$((i + 1))
  curl -fsSL -o "$WORK/p$i.jpg" "https://picsum.photos/seed/tt-wedding-$i/$w/$h.jpg"
  case "$who" in
    @admin) curl -fsS -b "$WORK/admin" -F "photo=@$WORK/p$i.jpg" "$BASE/album/api/upload" >/dev/null ;;
    *) curl -fsS -b "$WORK/guest" -F "by=$who" -F "photo=@$WORK/p$i.jpg" "$BASE/album/api/upload" >/dev/null ;;
  esac
  echo "uploaded $i/${#photos[@]} ($who, ${w}x${h})"
done

# Approve the guests' photos, add a few captions, and make every third photo public.
captions=("The first dance" "Signing the register" "By the river" "Cheers!" "With the family")
ids=$(curl -fsS -b "$WORK/admin" "$BASE/admin/api/photos?status=pending" | python3 -c 'import sys,json;[print(p["id"]) for p in json.load(sys.stdin)["photos"]]')
n=0
for id in $ids; do
  caption=""; [ $((n % 3)) -eq 0 ] && caption="${captions[$((n / 3 % ${#captions[@]}))]}"
  curl -fsS -b "$WORK/admin" -H 'Content-Type: application/json' \
    -d "{\"status\":\"approved\",\"caption\":\"$caption\"}" "$BASE/admin/api/photos/$id" >/dev/null
  n=$((n + 1))
done

ids=$(curl -fsS -b "$WORK/admin" "$BASE/admin/api/photos?status=approved" | python3 -c 'import sys,json;[print(p["id"]) for i,p in enumerate(json.load(sys.stdin)["photos"]) if i % 3 == 0]')
for id in $ids; do
  curl -fsS -b "$WORK/admin" -H 'Content-Type: application/json' -d '{"public":true}' "$BASE/admin/api/photos/$id" >/dev/null
done

echo "Done: $n guest photos approved, $(echo "$ids" | wc -w | tr -d ' ') marked public."
