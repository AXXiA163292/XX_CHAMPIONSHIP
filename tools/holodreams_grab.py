import html, re, urllib.request
from urllib.parse import urljoin, urlparse
START = "https://www.hololive-dreams.com/en/holomem"
IMG = re.compile(r'''(?:https?://|//|/|\.\./|\./)[^\s"'()<>\\`,{}]+?\.(?:png|webp|jpe?g|svg|avif)''', re.I)
CODE = re.compile(r'''["'(=]([^\s"'()<>]+?\.(?:js|mjs|css|json)(?:\?[^\s"'()<>]*)?)["')\s>]''')
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")
todo, seen, images = [START], set(), set()
host = urlparse(START).netloc
while todo and len(seen) < 300:
    url = todo.pop()
    if url in seen:
        continue
    seen.add(url)
    try:
        text = get(url).replace("\\/", "/").replace("\\u002F", "/")
    except Exception as e:
        print("skip", url, e)
        continue
    for m in IMG.findall(text):
        images.add(urljoin(url, html.unescape(m)))
    for m in CODE.findall(text):
        nxt = urljoin(url, m)
        if urlparse(nxt).netloc == host:
            todo.append(nxt)
images = sorted(images, key=lambda u: u.rsplit("/", 1)[-1].lower())
with open("holodreams_urls.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(images))
with open("holodreams_gallery.html", "w", encoding="utf-8") as f:
    f.write('<meta name="viewport" content="width=device-width"><body style="font:12px sans-serif;background:#888">')
    for u in images:
        u = html.escape(u)
        f.write(f'<p><img src="{u}" loading="lazy" style="max-width:100%;max-height:300px"><br><a href="{u}">{u}</a></p>')
print(len(images), "images from", len(seen), "files")
