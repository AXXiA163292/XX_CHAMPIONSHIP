"""Pre-render custom charts using the XX! Discord bot rendering pipeline."""
import argparse
import concurrent.futures
import io
import math
import os
import re
import time
import tempfile
import importlib
from pathlib import Path

import requests
from rg_converters import detect
from rg_converters.format import sus
from rg_converters.format.sonolus_leveldata import next_sekai
import sekaiworld.scores.render as render_module

# Match AXXiA_METADATA/render/app.py, including the bot's annotation.
for file in Path(render_module.__file__).parent.rglob('*.py'):
    source = file.read_text(encoding='utf-8')
    if 'Chart drawn by sbuga.com' in source:
        file.write_text(source.replace('Chart drawn by sbuga.com', 'drawn by XX! bot'), encoding='utf-8')
render_module = importlib.reload(render_module)
ChartRenderer = render_module.ChartRenderer
load_sus = render_module.load_sus

BASE = "https://xx.axxia163292.workers.dev/refresh"
SOURCE = re.compile(r"https://cdn\.untitledcharts\.com/[a-z0-9_./%+=-]+", re.I)
MAX_INPUT = 16_000_000
MAX_PNG = 20_000_000


def render(data, job):
    if "next_sekai" not in detect(data):
        raise ValueError("Unexpected chart format")
    score = next_sekai.load(data, next_sekai.ImportOptions(error_on_unsupported_feature=False))
    if not math.isfinite(score.duration) or not 0 <= score.duration <= 1800 or score.note_count > 80000:
        raise ValueError("Chart exceeds preview limits")
    with tempfile.TemporaryDirectory() as directory:
        tmp = Path(directory)
        sus_text, _ = sus.dumps(score, sus.ExportOptions(allow_layers=True))
        sus_path = tmp / "chart.sus"
        sus_path.write_text(sus_text, encoding="utf-8")
        kwargs = {}
        if job.get("jacket"):
            try:
                jacket_path = tmp / "jacket.png"
                jacket_path.write_bytes(download(job["jacket"]))
                kwargs["jacket"] = str(jacket_path)
            except Exception:
                pass  # A missing jacket should not prevent a chart preview.
        render_score, bar_lengths = load_sus(str(sus_path))
        img = ChartRenderer(
            render_score, title=job["title"], difficulty=job["difficulty"].lower(),
            bar_lengths=bar_lengths, **kwargs,
        ).render()
        png = io.BytesIO()
        img.save(png, format="PNG", optimize=True)
        scale = 1.0
        while png.tell() > 9_500_000 and scale > 0.3:
            scale *= 0.8
            png = io.BytesIO()
            img.resize((int(img.width * scale), int(img.height * scale))).save(png, format="PNG", optimize=True)
        blob = png.getvalue()
    if not blob.startswith(b"\x89PNG\r\n\x1a\n") or len(blob) > MAX_PNG:
        raise ValueError("Invalid or oversized PNG")
    return blob


def download(source):
    if not SOURCE.fullmatch(source):
        raise ValueError("Unsupported chart source")
    with requests.get(source, stream=True, timeout=(15, 60), allow_redirects=False) as response:
        if response.status_code != 200:
            raise RuntimeError(f"Chart HTTP {response.status_code}")
        data = bytearray()
        for chunk in response.iter_content(chunk_size=65536):
            data.extend(chunk)
            if len(data) > MAX_INPUT:
                raise ValueError("Chart exceeds download limit")
        return bytes(data)


def generate(job, auth):
    key = job["key"]
    if not re.fullmatch(r"[a-f0-9]{64}", key):
        raise ValueError("Invalid preview key")
    data = download(job["source"])
    png = render(data, job)
    response = requests.post(
        BASE,
        params={"part": "chart-preview", "key": key},
        headers={**auth, "Content-Type": "image/png"},
        data=png, timeout=(15, 90), allow_redirects=False,
    )
    if response.status_code != 200 or not response.json().get("ok"):
        raise RuntimeError(f"Upload HTTP {response.status_code}")
    return len(png)


def get_jobs(auth):
    for attempt in range(20):
        try:
            response = requests.get(BASE, params={"part": "chart-preview"}, headers=auth,
                                    timeout=(15, 90), allow_redirects=False)
            if response.status_code == 200:
                listing = response.json()
                if listing.get("version") == 2 and isinstance(listing.get("jobs"), list):
                    return listing["jobs"]
            print(f"Waiting for chart image endpoint ({response.status_code})", flush=True)
        except (requests.RequestException, ValueError):
            print("Waiting for chart image endpoint", flush=True)
        if attempt != 19:
            time.sleep(20)
    raise RuntimeError("Chart image endpoint did not become available")


def self_test():
    score = sus.loads("#BPM01: 120\n#00008: 01\n#00012: 11\n#00113: 11\n")
    data, _ = next_sekai.dumps(score)
    blob = render(data, {"title": "Synthetic test", "difficulty": "master", "level": "30", "id": "test"})
    assert len(blob) > 24
    print("XX! bot renderer and Sonolus converter passed")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    secret = os.environ.get("RANKING_ADMIN_KEY")
    if not secret:
        raise RuntimeError("Missing refresh credentials")
    auth = {"Authorization": "Bearer " + secret}
    jobs = get_jobs(auth)
    print(f"{len(jobs)} missing chart images", flush=True)
    successes = 0
    failures = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures = {executor.submit(generate, job, auth): job for job in jobs}
        for future in concurrent.futures.as_completed(futures):
            job = futures[future]
            try:
                size = future.result()
                successes += 1
                print(f"OK ({size} bytes)", flush=True)
            except Exception as error:
                failures += 1
                # Do not log unpublished chart titles or resource URLs.
                print(f"UNAVAILABLE: {type(error).__name__}", flush=True)
    print(f"Generated {successes}, unavailable {failures}", flush=True)
    if failures and not successes:
        raise RuntimeError("No missing chart images could be generated")


if __name__ == "__main__":
    main()
