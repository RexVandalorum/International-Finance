from pathlib import Path
import re,sys,html,base64
root=Path(sys.argv[1])
index=root/'index.html'
s=index.read_text()
def script(m):
    p=root/m.group(1).removeprefix('./').removeprefix('/')
    code=p.read_text()
    # Literal HTML closing script sequence must not end the enclosing element.
    code=re.sub(r'</script',r'<\\/script',code,flags=re.I)
    return '<script type="module">\n'+code+'\n</script>'
def css(m):
    p=root/m.group(1).removeprefix('./').removeprefix('/')
    text=p.read_text()
    def font(m):
        v=m.group(1).strip("'\"")
        if v.startswith('data:'):
            return m.group(0)
        f=(p.parent/v).resolve()
        if f.is_file() and f.suffix=='.woff2':
            return 'url(data:font/woff2;base64,'+base64.b64encode(f.read_bytes()).decode()+')'
        return m.group(0)
    text=re.sub(r'url\(([^)]+)\)',font,text)
    return '<style>\n'+text+'\n</style>'
s,n=re.subn(r'<script[^>]*src="([^"]+)"[^>]*>\s*</script>',script,s)
s,k=re.subn(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*/?>',css,s)
assert n==1 and k>=1,(n,k)
# Make sure no external Vite dependency links survive the inline conversion.
assert not re.search(r'(?:src|href)="(?:\./)?assets/',s.split('<script type="module">')[0])
dest=Path(sys.argv[2]);dest.write_text(s)
print(dest, dest.stat().st_size)
