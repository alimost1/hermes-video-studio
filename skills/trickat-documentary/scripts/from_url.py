"""Submit one documentary to a trusted Studio, wait, and download its media."""
import argparse
import json
import os
import shutil
import sys
import tempfile
import time
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def run():
    args = argparse.ArgumentParser(description=__doc__)
    source = args.add_mutually_exclusive_group(required=True)
    source.add_argument("url", nargs="?")
    source.add_argument("--project", type=uuid.UUID)
    args.add_argument("--language", choices=["ar", "darija", "fr", "en"], default="ar")
    args.add_argument("--duration", type=int, choices=[30, 60, 90], default=60)
    args.add_argument("--source-images", action="store_true")
    args.add_argument("--review", action="store_true")
    args.add_argument("--output", type=Path, default=Path("documentary.mp4"))
    args.add_argument("--timeout", type=int, default=3600, help="maximum seconds to wait")
    a = args.parse_args()
    base = os.environ.get("STUDIO_URL", "").rstrip("/")
    token = os.environ.get("STUDIO_TOKEN", "")
    host = urlsplit(base)
    if not host.netloc or host.username or host.password or host.path or host.query or host.fragment:
        raise ValueError("Set STUDIO_URL to the Studio origin.")
    if host.scheme != "https" and not (host.scheme == "http" and host.hostname in ("127.0.0.1", "localhost", "::1")):
        raise ValueError("Use HTTPS for a remote Studio.")
    if not token:
        raise ValueError("Configure STUDIO_TOKEN in the execution environment.")
    opener = build_opener(DirectOnly())
    def request(path, data=None):
        body = json.dumps(data).encode() if data is not None else None
        return opener.open(Request(base + path, body, headers={
            "Authorization": "Bearer " + token, "Content-Type": "application/json"
        }), timeout=60)
    def record(path, data=None):
        with request(path, data) as res:
            return json.load(res)
    if a.project:
        project = record("/api/projects/" + str(a.project))
    else:
        if "documentary" not in record("/api/config").get("styles", []):
            raise ValueError("This Studio needs the documentary update before it can accept this style.")
        data = dict(url=a.url, style="documentary", language=a.language, duration=a.duration, autoRender=not a.review)
        if a.source_images:
            data["useSourceImages"] = True
        project = record("/api/projects", data)
    project_id = str(uuid.UUID(project["id"]))
    if project.get("input", {}).get("style") != "documentary":
        raise ValueError("The selected project uses a different style.")
    print("Project", project_id, flush=True)
    deadline = time.monotonic() + a.timeout
    last = None
    while True:
        status = project["status"]
        if status != last:
            print(status, flush=True)
            last = status
        if status == "completed":
            break
        if status == "review":
            print(json.dumps(project["storyboard"], ensure_ascii=False, indent=2))
            return
        if status == "failed":
            raise ValueError(project.get("error") or "Studio render failed.")
        if time.monotonic() >= deadline:
            raise ValueError(f"Job is still pending. Resume with --project {project_id}.")
        time.sleep(min(5, max(0, deadline-time.monotonic())))
        project = record("/api/projects/" + project_id)

    for key, dest in [("output", a.output), ("subtitles", a.output.with_suffix(".srt"))]:
        path = project[key]
        if not path.startswith(f"/api/assets/{project_id}/") or any(ch in path.rsplit("/",1)[-1] for ch in "?#%\\") or "/" in path[len(f"/api/assets/{project_id}/"):]:
            raise ValueError("Unexpected media path in the Studio response.")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
            temp = Path(tmp.name)
        try:
            with request(path) as response, temp.open("wb") as f:
                shutil.copyfileobj(response, f)
                if response.headers.get("Content-Length") and f.tell()!=int(response.headers["Content-Length"]):
                    raise ValueError("Incomplete download.")
            os.replace(temp, dest)
        finally:
            temp.unlink(missing_ok=True)
        print(dest.resolve())


if __name__ == "__main__":
    try:
        run()
    except HTTPError as err:
        try:
            detail = json.load(err).get("error", str(err.reason))
        except (ValueError, AttributeError):
            detail = str(err.reason)
        sys.exit(f"Studio HTTP {err.code}: {detail}")
    except (ValueError, KeyError, OSError, URLError) as err:
        sys.exit(str(err))
