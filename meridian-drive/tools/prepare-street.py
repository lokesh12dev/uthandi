# Run from meridian-drive with a directory of original Avatar Studio models.
# Requires Python 3 and Pillow with WebP support.
import sys
from pathlib import Path
import json,struct,sys
def read(path):
 f=open(path,'rb');f.seek(12);d=json.loads(f.read(struct.unpack('I',f.read(4))[0]+4)[4:]);f.read(8);return d,f.read()

import io
from PIL import Image
for path in Path(sys.argv[1]).glob('*.glb'):
 d,b=read(path)
 name=path.stem.split('_')[0]
 if name.removesuffix('alt') not in 'arjun andre carlos daniel emma priya mei aisha ryan ethan hannah james kenji leo luca marcus mia noah olivia sophia'.split(): continue
 keep={'Body','Hair','Outfit_original','Skin_original'}
 if name.endswith('alt'):keep={'Body','Hair','Top_tee','Skin_tee','Trousers','Shoes'}
 if name=='ryan':keep={'Body','Hair','Top_shirt','Skin_shirt','Trousers','Shoes'}
 data=bytearray()
 tables={}
 def take(key,i):
  table=tables.setdefault(key,{})
  if i in table:return table[i][0]
  o=d[key][i];idx=len(table);table[i]=(idx,o)
  if key=='meshes':
   o.pop('weights',None);o.pop('extras',None)
   for p in o['primitives']:
    p.pop('targets',None)
    p['attributes']={k:take('accessors',v) for k,v in p['attributes'].items()}
    p['indices']=take('accessors',p['indices'])
    p['material']=take('materials',p['material'])
  if key=='materials':
   for obj in [o,o.get('pbrMetallicRoughness',{})]:
    for k,v in obj.items():
     if k.endswith('Texture'):v['index']=take('textures',v['index'])
  if key=='textures':
   t=o.get('extensions',{}).get('EXT_texture_webp',o)
   t['source']=take('images',t['source'])
  if key in ['accessors','images']:o['bufferView']=take('bufferViews',o['bufferView'])
  if key=='bufferViews':
   pos=o.get('byteOffset',0);raw=b[pos:pos+o['byteLength']]
   if raw[:4]==b'RIFF':
    im=Image.open(io.BytesIO(raw));im.thumbnail((768,768));buf=io.BytesIO();im.save(buf,'WEBP',quality=86);raw=buf.getvalue()
   data.extend(bytes(-len(data)%4));o.update(byteOffset=len(data),byteLength=len(raw));data.extend(raw)
  return idx
 for n in d['nodes']:
  if 'mesh'in n:
   if n['name'] in keep:n['mesh']=take('meshes',n['mesh'])
   else:n.pop('mesh');n.pop('skin',None)
 for s in d['skins']:s['inverseBindMatrices']=take('accessors',s['inverseBindMatrices'])
 d['animations']=[a for a in d['animations'] if a['name'] in ['Idle','Walk','Wave','Talk','Phone','Argue']]
 for a in d['animations']:
  sam=a['samplers'];a['samplers']=[];ch=a['channels'];a['channels']=[]
  for c in ch:
   t=c['target'];bone=d['nodes'][t['node']]['name']
   if not bone.startswith('mixamorig:') or t['path']!='rotation' and t['path']!='translation' or t['path']=='translation' and not bone.endswith('Hips'):continue
   m=sam[c['sampler']];c['sampler']=len(a['samplers']);a['samplers'].append(m);a['channels'].append(c)
   for k in ('input','output'):m[k]=take('accessors',m[k])
 for k,v in tables.items():d[k]=[o for _,o in v.values()]
 data.extend(bytes(-len(data)%4));d['buffers'][0]['byteLength']=len(data)
 j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 open('assets/people/metro/'+name+'.glb','wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
 print(name,len(data))
