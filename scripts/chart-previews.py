"""Pre-render XX! custom charts with Sbuga's upstream chart image library."""
import argparse
import concurrent.futures
import io
import math
import os
import re
import time

import requests
from rg_converters.format import sus
from rg_converters.format.sonolus_leveldata import next_sekai
from sekaiworld.scores import ChartRenderer

BASE = "https://xx.axxia163292.workers.dev/refresh"
SOURCE = re.compile(r"https://cdn\.untitledcharts\.com/[a-f0-9/]+", re.I)
MAX_INPUT = 16_000_000
MAX_PNG = 20_000_000


def render(data, job):
    # Use the actual upstream converter and Sbuga renderer. Never silently
    # drop unsupported chart features to manufacture a preview.
    score = next_sekai.load(data)
    if not math.isfinite(score.duration) or not 0 <= score.duration <= 1800 or score.note_count > 80000:
        raise ValueError("Chart exceeds preview limits")
    png = io.BytesIO()
    ChartRenderer(
        score,
        title=job["title"],
        difficulty=job["difficulty"],
        playlevel=job["level"],
        chart_id=job["id"],
    ).render().save(png, format="PNG")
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
                if listing.get("version") == 1 and isinstance(listing.get("jobs"), list):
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
    print("Sbuga renderer and Sonolus converter passed")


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
