#!/usr/bin/env python3
import http.server
import socketserver
import sys
from pathlib import Path

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HOST = sys.argv[2] if len(sys.argv) > 2 else "0.0.0.0"

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    Path(__file__).parent.resolve()
    with ReusableTCPServer((HOST, PORT), Handler) as httpd:
        print(f"Sales dashboard: http://{HOST}:{PORT}/  (also try http://localhost:{PORT}/)")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
