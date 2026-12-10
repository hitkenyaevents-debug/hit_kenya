#!/usr/bin/env python3
"""Apply only two surgical insertions and add two namespaced assets. No remote actions."""
import argparse, pathlib, sys, difflib
P=pathlib.Path
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('repository',type=P,help='Root of extracted current HIT KENYA repository')
ap.add_argument('--apply',action='store_true',help='Write changes (default is dry run)')
a=ap.parse_args(); root=a.repository.resolve(); source=P(__file__).resolve().parent
owner=root/'owner/index.html'; adapter=root/'assets/workforce/api.js'
def fail(m):sys.exit('STOP: '+m+' No files written by preflight.')
try: h=owner.read_bytes().decode('utf-8'); j=adapter.read_bytes().decode('utf-8')
except (OSError,UnicodeError) as e:fail(str(e))
html_add='<link rel="stylesheet" href="../assets/owner-permissions/centre.css"><script defer src="../assets/owner-permissions/centre.js"></script>'
api_add="permissionsRequest:(name,args)=>{if(!['hk_permissions_lookup','hk_permissions_customer_set'].includes(name))throw Error('Unknown permissions endpoint');return rpc(name,args);},"
# Require expected owner shell and in-memory adapter; fail closed for different versions.
for needle in ['data-portal="owner"','id="app"','id="navigation"','id="accountrole"','id="mode"','assets/workforce/portal.js','assets/workforce/api.js']:
 if needle not in h:fail('Owner page incompatible: '+needle)
for needle in ['g.HKWorkforceAPI={','rpc=(name,args={})=>request(','assign:','revoke:','access:']:
 if needle not in j:fail('API adapter incompatible: '+needle)
if html_add not in h:
 if h.count('</head>')!=1 or 'owner-permissions/centre' in h:fail('Ambiguous owner insertion')
 h2=h.replace('</head>',html_add+'</head>',1)
else:h2=h
if api_add not in j:
 if j.count('g.HKWorkforceAPI={')!=1 or 'permissionsRequest:' in j:fail('Ambiguous adapter insertion')
 j2=j.replace('g.HKWorkforceAPI={','g.HKWorkforceAPI={'+api_add,1)
else:j2=j
changes={owner:h2.encode(),adapter:j2.encode()}
for name in ['centre.js','centre.css']:
 dst=root/'assets/owner-permissions'/name; data=(source/'assets/owner-permissions'/name).read_bytes()
 if dst.exists() and dst.read_bytes()!=data:fail('Existing unrelated or changed permissions asset: '+str(dst))
 changes[dst]=data
for path,data in changes.items():
 old=path.read_bytes() if path.exists() else None
 print(('UNCHANGED ' if old==data else 'UPDATE    ' if old is not None else 'ADD       ')+str(path.relative_to(root)))
if not a.apply:print('Dry run only. Use --apply after reviewing and backing up.');sys.exit(0)
for path,data in changes.items():
 if path.exists() and path.read_bytes()==data:continue
 path.parent.mkdir(parents=True,exist_ok=True); path.write_bytes(data)
print('Patch applied locally. Review git diff before committing. No database or live deployment performed.')
