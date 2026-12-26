#!/bin/bash
cd "$(dirname "$0")" || exit 1
exec /usr/bin/python3 - <<'PY'
import http.server,subprocess,os
class Local(http.server.SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript','.wasm':'application/wasm'}
    def log_message(self,*args): pass
    def send_head(self):
        name=os.path.relpath(self.translate_path(self.path))
        if name not in ('.','index.html','stage.js','galaxy.js') and name not in ('vision_bundle.mjs','vision_wasm_internal.js','vision_wasm_internal.wasm','hand_landmarker.task'):
            return self.send_error(404)
        return super().send_head()
try: httpd=http.server.ThreadingHTTPServer(('127.0.0.1',8712),Local)
except OSError: httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),Local)
url='http://127.0.0.1:%s/'%httpd.server_port
print('掌中宇宙已启动',url,'\nC 开启摄像头，F 全屏，R 自动演示。结束后在此窗口按 Control+C。',flush=True)
if subprocess.call(['open','-a','Google Chrome',url]): subprocess.call(['open',url])
try: httpd.serve_forever()
except KeyboardInterrupt: pass
PY
