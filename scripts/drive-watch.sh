#!/bin/bash
# Poll the Kaycee Drive folder for new product photos.
#
# Run by the launchd agent com.kaycee.drive-sync (see scripts/drive-watch.plist).
# Downloads new images into Bag_catalog_pictures/00_source/ and stops there:
# turning a photo into a product still needs a SKU/line/colour decision, so
# nothing is rendered or published automatically.
#
#   tail -f ~/Library/Logs/kaycee-drive-sync.log

set -uo pipefail

REPO="/Users/abhinavkaushik/kaycee_bags_clone"
PY="$REPO/.venv/bin/python"
LOG="$HOME/Library/Logs/kaycee-drive-sync.log"

mkdir -p "$(dirname "$LOG")"
stamp() { date "+%Y-%m-%d %H:%M:%S"; }
log() { echo "$(stamp)  $*" >>"$LOG"; }

# Keep the log from growing without bound (roughly 2 MB).
if [[ -f "$LOG" ]] && [[ $(wc -c <"$LOG") -gt 2000000 ]]; then
    tail -n 2000 "$LOG" >"$LOG.tmp" && mv "$LOG.tmp" "$LOG"
    log "log truncated"
fi

if [[ ! -x "$PY" ]]; then
    log "ERROR venv interpreter missing at $PY — rebuild the venv"
    exit 0
fi

# No credentials yet is the expected state, not an error. Exit quietly so
# launchd does not treat it as a failing job.
if [[ ! -f "$REPO/.gdrive-service-key.json" && ! -f "$REPO/.gdrive-client-secret.json" ]]; then
    log "idle: no Drive credentials present (.gdrive-service-key.json) — nothing to do"
    exit 0
fi

log "polling Drive..."
OUT=$("$PY" "$REPO/scripts/gdrive-sync.py" 2>&1)
RC=$?
while IFS= read -r line; do
    [[ -n "$line" ]] && log "  $line"
done <<<"$OUT"

if [[ $RC -ne 0 ]]; then
    log "gdrive-sync exited $RC"
else
    log "done"
fi
exit 0
