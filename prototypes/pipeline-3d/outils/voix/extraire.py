import re, glob, json, sys
files=[f for f in glob.glob('src/adventure/histoire/*.ts') if not f.endswith('.test.ts')]+glob.glob('prototypes/pipeline-3d/src/*.ts')
S=r"""('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")"""
Q=r"""(?:'([a-z\-]+)'|([A-Z_]+))"""
pats=[re.compile(r"qui:\s*"+Q+r"\s*,\s*texte:\s*"+S, re.S),
      re.compile(r"texte:\s*"+S+r"\s*,\s*qui:\s*"+Q, re.S),
      re.compile(r"\bdire\(\s*"+Q+r"\s*,\s*"+S, re.S)]
out={}; dyn=[]
for f in files:
    s=open(f).read()
    for i,p in enumerate(pats):
        for m in p.finditer(s):
            g=m.groups()
            if i==1: txt,qa,qb=g[0],g[1],g[2]
            else: qa,qb,txt=g
            qui=qa or qb; t=txt[1:-1]
            if '${' in t: dyn.append((f,qui,t)); continue
            t=t.replace("\\'","'")
            out[(qui,t)]=f
json.dump([{'qui':q,'texte':t,'f':f} for (q,t),f in sorted(out.items())],open(sys.argv[1],'w'),ensure_ascii=False,indent=0)
import collections; c=collections.Counter(q for q,_ in out)
print(len(out), c.most_common())
print('DYN',len(dyn)); [print('  ',x) for x in dyn[:40]]
