"""python fx.py jobs.json : [{name,prompt,w,h,seed,refs:[png],steps}] (프롬프트를 먼저 모두 인코딩한 뒤 그림)"""
import torch,json,sys,gc,time,os
from diffusers import Flux2KleinPipeline
from PIL import Image
K='k'; torch.set_num_threads(4); dt=torch.bfloat16; t0=time.time(); log=lambda *a:print(round(time.time()-t0),*a,flush=True)
jobs=json.load(open(sys.argv[1])); jobs=[j for j in jobs if not os.path.exists(j['name']+'.png')]
p=Flux2KleinPipeline.from_pretrained(K,transformer=None,vae=None,torch_dtype=dt); log('te')
emb={}
with torch.no_grad():
    for t in {j['prompt'] for j in jobs}: emb[t]=p.encode_prompt(prompt=t,device='cpu')[0]
log('encoded'); del p; gc.collect()
p=Flux2KleinPipeline.from_pretrained(K,text_encoder=None,tokenizer=None,torch_dtype=dt); log('dit')
for j in jobs:
    kw={}
    if j.get('refs'): kw['image']=[Image.open(r).convert('RGB') for r in j['refs']]
    if os.path.exists("PAUSE"): break
    im=p(prompt_embeds=emb[j['prompt']],width=j['w'],height=j['h'],num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator().manual_seed(j.get('seed',1)),**kw).images[0]; im.save(j['name']+'.png'); log(j['name'])
