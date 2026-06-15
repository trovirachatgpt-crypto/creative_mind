#!/bin/bash
set -e

cd /home/z/my-project

# Start Python static server on port 3099 in background
python3 -c "
import http.server, socketserver

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='/home/z/my-project', **kwargs)
    def log_message(self, *args): pass

with socketserver.TCPServer(('0.0.0.0', 3099), Handler) as httpd:
    print('Static server ready on port 3099', flush=True)
    httpd.serve_forever()
" &
SERVER_PID=$!

# Wait for server
sleep 2

# Verify server
echo "Server PID: $SERVER_PID"
if ! kill -0 $SERVER_PID 2>/dev/null; then
    echo "FATAL: Server died immediately"
    exit 1
fi

echo "Testing connectivity..."
RESULT=$(curl -s -o /dev/null -w "%{http_code}" --max-time 3 http://127.0.0.1:3099/static-login.html 2>&1)
echo "Direct curl: HTTP $RESULT"

# Use agent-browser
echo "Opening in browser..."
agent-browser open "http://localhost:81/?XTransformPort=3099/static-login.html" 2>&1
sleep 8

TITLE=$(agent-browser eval "document.title" 2>&1)
echo "Page title: $TITLE"

SNAPSHOT=$(agent-browser snapshot -i 2>&1)
echo "Interactive elements: $SNAPSHOT"

# Take screenshot
agent-browser screenshot /home/z/my-project/preview-final.png 2>&1

# Keep server alive
echo "Preview complete. Server still running on port 3099."
wait $SERVER_PID 2>/dev/null
