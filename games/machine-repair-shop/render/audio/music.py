import sys,json,os,time,torch,soundfile as sf
from diffusers import AceStepPipeline
torch.set_num_threads(4); P=AceStepPipeline.from_pretrained('x',torch_dtype=torch.bfloat16)
for j in json.load(open(sys.argv[1])):
    f=j['out']
    if os.path.exists(f): continue
    t=time.time(); a=P(prompt=j['prompt'],lyrics='[Instrumental]',audio_duration=j['dur'],num_inference_steps=8,bpm=j['bpm'],keyscale=j['key'],timesignature=j.get('ts','4'),guidance_scale=1.0,generator=torch.Generator().manual_seed(j['seed'])).audios
    x=a[0].float().cpu().numpy().T; sf.write(f,x,48000); print(f,x.shape,round(time.time()-t),flush=True)
