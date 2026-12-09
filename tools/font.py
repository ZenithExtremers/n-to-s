# 使っている文字だけのフォントを作る: python3 tools/font.py <@fontsource/wdxl-lubrifont-jp-n の files フォルダ>
import sys,glob,subprocess
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
t=''.join(open(f,encoding='utf8').read() for f in glob.glob('js/*.js')+['index.html'])
t+=''.join(chr(c) for c in list(range(0x20,0x7f))+list(range(0x3041,0x30ff)))+'　、。！？「」（）・ー〜：−＋％◀▶'
open('/tmp/chars.txt','w',encoding='utf8').write(''.join(sorted(set(t))))
fs=[]
for i,k in enumerate(('japanese','latin')):
    src=f'{sys.argv[1]}/wdxl-lubrifont-jp-n-{k}-400-normal.woff2'; o=f'/tmp/l{i}.ttf'
    subprocess.check_call(['pyftsubset',src,'--text-file=/tmp/chars.txt','--layout-features=','--output-file='+o]); fs.append(o)
try: m=Merger().merge(fs)
except Exception as e: print('merge',e); m=TTFont(fs[0])
m.flavor='woff2'; m.save('fonts/lubri.woff2')
a=set(m.getBestCmap()); print('足りない文字:',''.join(c for c in sorted(set(t)) if ord(c) not in a and ord(c)>32))
