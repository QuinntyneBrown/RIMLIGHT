"""Serve the two offline guides and their art to the local browser."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ALLOWED = [(ROOT / name).resolve() for name in (
    "docs/design-system", "docs/mocks", "docs/design-catalog",
    "frontend/public/img", "frontend/public/licences.txt", "frontend/public/icon.svg",
    "frontend/src/assets/court.css", "frontend/src/assets/fonts",
)]


class Guide(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        if self.path == "/favicon.ico":
            self.path = "/frontend/public/icon.svg"
        path = Path(self.translate_path(self.path)).resolve()
        if path == ROOT:
            self.send_response(302)
            self.send_header("Location", "/docs/design-system/index.html")
            self.end_headers()
            return
        if not any(path.is_relative_to(root) for root in ALLOWED) or not path.is_file():
            return self.send_error(404)
        return super().send_head()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 49181), Guide).serve_forever()
