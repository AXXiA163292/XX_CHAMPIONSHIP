"""Compare only same-title candidates during publication, never in the Worker."""
import concurrent.futures
import io
import json
import sys
import unicodedata
import urllib.parse
import urllib.request
from collections import defaultdict
from PIL import Image, ImageStat, ImageChops

HOSTS = {'storage.sekai.best', 'cdn.holodori.dev', 'cdn.untitledcharts.com',
         'coconut-tree.sonolus.com', 'cc-assets.milkbun.org'}
Image.MAX_IMAGE_PIXELS = 12000000


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def thumbnail(url):
    try:
        parts = urllib.parse.urlsplit(url)
        if parts.scheme != 'https' or parts.netloc not in HOSTS:
            return None
        with urllib.request.build_opener(Direct).open(url, timeout=6) as response:
            data = response.read(5000001)
        if len(data) > 5000000:
            return None
        with Image.open(io.BytesIO(data), formats=['PNG', 'JPEG', 'WEBP']) as image:
            return image.convert('RGB').resize((32, 32), Image.Resampling.LANCZOS)
    except Exception:
        return None


def same(a, b):
    if a is None or b is None or max(ImageStat.Stat(a).stddev) < 12:
        return False
    return max(ImageStat.Stat(ImageChops.difference(a, b)).rms) <= 8


def match(songs):
    groups = defaultdict(list)
    for song in songs:
        titles = {unicodedata.normalize('NFKC', t).strip().lower() for t in song['titles']}
        for title in titles - {'', '-', 'n/a'}:
            groups[title].append(song)
    groups = [g for g in groups.values() if 1 < len(g) <= 24]
    urls = sorted({s['url'] for group in groups for s in group if s['url']})
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        images = dict(zip(urls, pool.map(thumbnail, urls)))
    pairs = set()
    for group in groups:
        for i, a in enumerate(group):
            for b in group[:i]:
                if same(images.get(a['url']), images.get(b['url'])):
                    pairs.add(tuple(sorted((a['id'], b['id']))))
    return sorted(pairs)


if __name__ == '__main__':
    print(json.dumps(match(json.load(sys.stdin))))
