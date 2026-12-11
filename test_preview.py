"""Check the launcher serves this checkout and opens a localhost URL."""
from http.server import ThreadingHTTPServer
from pathlib import Path
import runpy
from threading import Thread
import unittest
from unittest.mock import patch
from urllib.request import urlopen


class PreviewTest(unittest.TestCase):
    def test_preview_serves_site_and_opens_localhost(self):
        def serve_one_request(server):
            self.assertEqual(server.server_address[0], "127.0.0.1")
            url = opener.call_args[0][0]
            self.assertEqual(url, f"http://localhost:{server.server_port}/#videos")
            request = Thread(target=server.handle_request, daemon=True)
            request.start()
            try:
                with urlopen(url, timeout=5) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn(b"NO FRILLS (the band from Toronto)", response.read())
            finally:
                request.join(timeout=5)
            self.assertFalse(request.is_alive())

        with patch("webbrowser.open", return_value=True) as opener:
            with patch.object(ThreadingHTTPServer, "serve_forever", serve_one_request):
                runpy.run_path(str(Path(__file__).with_name("Preview.command")))
            opener.assert_called_once()


if __name__ == "__main__":
    unittest.main()
