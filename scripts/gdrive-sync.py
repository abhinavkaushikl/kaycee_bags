#!/usr/bin/env python3
"""
Download new images from a Google Drive folder into Bag_catalog_pictures/00_source/.

Uses the Google Drive API via a service account or OAuth desktop credentials.
Skips files already present locally (by name) and records sync state in
scripts/gdrive-config.json so successive runs are incremental.

Setup (one-time):
    pip install google-api-python-client google-auth-oauthlib
    # Then EITHER:
    #   a) Place a service-account key at .gdrive-service-key.json, OR
    #   b) Place an OAuth client_secret at .gdrive-client-secret.json
    #      and run this script once — it opens a browser for consent and
    #      saves a token to .gdrive-creds.json (gitignored).

Usage:
    python3 scripts/gdrive-sync.py                # sync new images
    python3 scripts/gdrive-sync.py --dry-run      # list what would be downloaded
    python3 scripts/gdrive-sync.py --list          # just list remote files
    python3 scripts/gdrive-sync.py --folder-id ID  # override the folder
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "scripts" / "gdrive-config.json"
SOURCE_DIR = ROOT / "Bag_catalog_pictures" / "00_source"
SERVICE_KEY = ROOT / ".gdrive-service-key.json"
CLIENT_SECRET = ROOT / ".gdrive-client-secret.json"
TOKEN_PATH = ROOT / ".gdrive-creds.json"

SCOPES = ["https://www.googleapis.com/auth/drive.readonly"]
IMAGE_MIMES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


def load_config() -> dict:
    if CONFIG_PATH.exists():
        return json.loads(CONFIG_PATH.read_text())
    return {
        "folder_id": "1kXAWrrbLNNWA8maf33K4R3iSXVw8ivbm",
        "synced_files": {},
    }


def save_config(cfg: dict) -> None:
    CONFIG_PATH.write_text(json.dumps(cfg, indent=2) + "\n")


def get_credentials():
    """Build Google credentials from a service key or OAuth flow."""
    if SERVICE_KEY.exists():
        from google.oauth2 import service_account

        return service_account.Credentials.from_service_account_file(
            str(SERVICE_KEY), scopes=SCOPES
        )

    if CLIENT_SECRET.exists():
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from google_auth_oauthlib.flow import InstalledAppFlow

        creds = None
        if TOKEN_PATH.exists():
            creds = Credentials.from_authorized_user_file(str(TOKEN_PATH), SCOPES)

        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                flow = InstalledAppFlow.from_client_secrets_file(
                    str(CLIENT_SECRET), SCOPES
                )
                creds = flow.run_local_server(port=0)
            TOKEN_PATH.write_text(creds.to_json())
        return creds

    sys.exit(
        "No Google credentials found.\n"
        "Place one of these in the project root:\n"
        f"  {SERVICE_KEY.name}   (service account key)\n"
        f"  {CLIENT_SECRET.name} (OAuth client secret)\n"
        "Or authorize the claude.ai Google Drive connector instead."
    )


def build_service():
    try:
        from googleapiclient.discovery import build
    except ImportError:
        sys.exit(
            "The Google API client is not installed in this interpreter.\n"
            f"Run it from the project venv instead:\n"
            f"  .venv/bin/python scripts/gdrive-sync.py\n"
            "Or install into the current one:\n"
            "  pip install google-api-python-client google-auth-oauthlib"
        )

    creds = get_credentials()
    return build("drive", "v3", credentials=creds)


def list_remote_files(service, folder_id: str) -> list[dict]:
    """List image files in the target Drive folder."""
    files = []
    page_token = None

    while True:
        q = f"'{folder_id}' in parents and trashed = false"
        resp = (
            service.files()
            .list(
                q=q,
                fields="nextPageToken, files(id, name, mimeType, modifiedTime, size)",
                pageSize=100,
                pageToken=page_token,
            )
            .execute()
        )
        for f in resp.get("files", []):
            if f.get("mimeType") in IMAGE_MIMES:
                files.append(f)
        page_token = resp.get("nextPageToken")
        if not page_token:
            break

    return files


def download_file(service, file_id: str, dest: Path) -> None:
    """Download a file from Drive to a local path."""
    from googleapiclient.http import MediaIoBaseDownload
    import io

    request = service.files().get_media(fileId=file_id)
    dest.parent.mkdir(parents=True, exist_ok=True)

    with open(dest, "wb") as fh:
        downloader = MediaIoBaseDownload(fh, request)
        done = False
        while not done:
            _, done = downloader.next_chunk()


def sync(args: argparse.Namespace) -> None:
    cfg = load_config()
    folder_id = args.folder_id or cfg["folder_id"]
    cfg["folder_id"] = folder_id

    service = build_service()
    remote = list_remote_files(service, folder_id)

    if args.list:
        for f in remote:
            size_kb = int(f.get("size", 0)) // 1024
            print(f"  {f['name']:50s}  {size_kb:>6d} KB  {f['modifiedTime']}")
        print(f"\n{len(remote)} image files in folder {folder_id}")
        return

    local_files = {p.name for p in SOURCE_DIR.iterdir()} if SOURCE_DIR.exists() else set()
    synced = cfg.get("synced_files", {})

    new_files = [f for f in remote if f["name"] not in local_files and f["id"] not in synced]

    if not new_files:
        print("Nothing new to sync.")
        save_config(cfg)
        return

    print(f"Found {len(new_files)} new image(s) to download:\n")
    for f in new_files:
        size_kb = int(f.get("size", 0)) // 1024
        print(f"  {f['name']:50s}  {size_kb:>6d} KB")

    if args.dry_run:
        print(f"\n--dry-run: would download {len(new_files)} file(s)")
        return

    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    downloaded = 0

    for f in new_files:
        dest = SOURCE_DIR / f["name"]
        print(f"  downloading {f['name']}...", end="", flush=True)
        try:
            download_file(service, f["id"], dest)
            synced[f["id"]] = f["name"]
            downloaded += 1
            print(" done")
        except Exception as e:
            print(f" FAILED: {e}")

    cfg["synced_files"] = synced
    save_config(cfg)
    print(f"\nSynced {downloaded}/{len(new_files)} file(s) to {SOURCE_DIR}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="show what would be downloaded without downloading")
    ap.add_argument("--list", action="store_true", help="list remote files and exit")
    ap.add_argument("--folder-id", help="override the Drive folder ID")
    args = ap.parse_args()

    try:
        sync(args)
    except KeyboardInterrupt:
        print("\ncancelled")
        sys.exit(1)


if __name__ == "__main__":
    main()
