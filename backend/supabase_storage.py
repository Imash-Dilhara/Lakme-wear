import os
import json
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Optional

from fastapi import HTTPException


def load_env_file() -> dict:
    env_path = Path(__file__).resolve().parent / ".env"
    values = {}
    if env_path.is_file():
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            values[key.strip()] = val.strip().strip('"').strip("'")
    return values


def get_supabase_config() -> dict:
    env_vals = load_env_file()

    def read_var(*names: str, default: str = "") -> str:
        for name in names:
            val = os.getenv(name) or env_vals.get(name, "")
            if val:
                return val.strip()
        return default

    mode = read_var("STORAGE_MODE", default="local").lower()
    url = read_var("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL").rstrip("/")
    key = read_var(
        "SUPABASE_SECRET_KEY",
        "SUPABASE_SERVICE_ROLE_KEY",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        "SUPABASE_ANON_KEY",
    )
    bucket = read_var("SUPABASE_BUCKET", default="designs")

    return {
        "mode": mode,
        "url": url,
        "key": key,
        "bucket": bucket,
        "enabled": mode == "supabase" and bool(url and key),
    }


def upload_to_supabase(
    image_bytes: bytes,
    content_type: str,
    folder: str,
    filename: str,
) -> str:
    cfg = get_supabase_config()
    if not cfg["enabled"]:
        raise HTTPException(
            status_code=500,
            detail="Supabase is not configured in backend/.env.",
        )

    bucket = cfg["bucket"]
    object_path = f"{folder.strip('/')}/{filename}" if folder else filename
    encoded_path = urllib.parse.quote(object_path, safe="/")
    upload_url = f"{cfg['url']}/storage/v1/object/{bucket}/{encoded_path}"

    headers = {
        "apikey": cfg["key"],
        "Authorization": f"Bearer {cfg['key']}",
        "Content-Type": content_type,
        "x-upsert": "true",
    }

    req = urllib.request.Request(upload_url, data=image_bytes, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            resp.read()
    except urllib.error.HTTPError as exc:
        raw_err = exc.read().decode("utf-8", errors="replace")
        try:
            err_json = json.loads(raw_err)
            err_msg = err_json.get("message") or err_json.get("error") or raw_err
        except Exception:
            err_msg = raw_err
        raise HTTPException(
            status_code=502,
            detail=f"Supabase upload failed (bucket '{bucket}'): {err_msg}",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to Supabase Storage: {exc}",
        )

    return f"{cfg['url']}/storage/v1/object/public/{bucket}/{encoded_path}"


def delete_from_supabase(image_url: Optional[str]) -> bool:
    if not image_url:
        return False

    cfg = get_supabase_config()
    if not cfg["enabled"]:
        return False

    public_prefix = f"{cfg['url']}/storage/v1/object/public/"
    if not image_url.startswith(public_prefix):
        return False

    remainder = image_url[len(public_prefix):]
    if "/" not in remainder:
        return False

    bucket, object_path = remainder.split("/", 1)
    delete_url = f"{cfg['url']}/storage/v1/object/{bucket}/{object_path}"

    headers = {
        "apikey": cfg["key"],
        "Authorization": f"Bearer {cfg['key']}",
    }

    req = urllib.request.Request(delete_url, headers=headers, method="DELETE")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            resp.read()
        return True
    except Exception:
        return False
