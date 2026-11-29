#!/usr/bin/env bash
# Rebuild public/kahfi01 asset folders that are not committed (Poly Haven, all CC0).
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/fetch_polyhaven.py public/kahfi01 1k \
  hdri:qwantani_night_puresky hdri:qwantani_moonrise_puresky hdri:kloppenheim_02_puresky \
  tex:cliff_side tex:rock_face_03 tex:rocky_trail tex:rocks_ground_05 tex:dry_riverbed_rock tex:castle_wall_slates tex:stone_wall \
  model:namaqualand_boulder_02 model:namaqualand_boulder_05 model:rock_face_01 model:dry_branches_medium_01
