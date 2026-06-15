import http.server
import socketserver
import os
import threading

class StaticHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='/home/z/my-project', **kwargs)
    
    def log_message(self, format, *args):
        pass  # Suppress logging

PORT = 3000
with socketserver.TCPServer(('0.0.0.0', PORT), StaticHandler) as httpd:
    print(f'Static server on {PORT}', flush=True)
    httpd.serve_forever()
