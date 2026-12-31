"""확대 작업대, 쉬는 시간 가게, 단계별 명진단 소리. python sfx2.py files.json [이름...] (재료와 함수는 sfx.py 와 같다)"""
import sys, os; os.chdir(os.path.dirname(os.path.abspath(__file__))); exec(open('sfx.py').read().split("\nout('click'")[0]); O = out; ONLY = sys.argv[2:]
def make(name, f, *a):
    if not ONLY or name in ONLY: O(name, f(), *a)
# 손질
for i, (a, s) in enumerate(((.0, 0), (.25, 2), (.12, -2)), 1): make(f'rub{i}', lambda a=a, s=s: mix((L('sawing-1', a, a + .2, st=4 + s, hp=900, lp=8500), 0, 0), (L('foley-fabric-slide', b=.22), -4, 0)), -22, .05, .06)
make('pull', lambda: mix((L('creak2', b=.22, st=2), -5, 0), (L('twig_snap-1', b=.25), -2, .1), (L('pop-large-out'), 0, .12), (L('impactMetal_medium_003'), -6, .16)), -17, .12)
make('shine', lambda: mix((L('shimmer-short-sparkle'), 0, 0), (L('tone-ding-high'), -6, .05)), -20, .12, .2)
make('drip', lambda: mix((L('pop-medium-bubble'), 0, 0), (L('pop-small-bubble', st=3), -4, .14), (L('pop-medium-bubble', st=5), -7, .27)), -20, .08)
# 확대 작업대
make('zoom', lambda: mix((L('move-zoom-in'), 0, 0), (L('impactWood_light_002'), -6, .12)), -21, .08)
make('ratchet', lambda: L('mechanical-ratchet-light', b=.09), -21, .06)
make('slide', lambda: mix((L('foley-glass-slide', b=.2, lp=5000), 0, 0), (L('impactMetal_light_001', b=.1), -12, 0)), -24, .05, .08)
make('squeeze', lambda: mix((L('spring-3', b=.3), 0, 0), (L('creak3', b=.25, st=5), -10, 0)), -21, .06)
make('snap', lambda: mix((L('mechanical-latch-heavy'), 0, 0), (L('impactMetal_light_004'), -5, .01), (L('tone-ding-mid'), -13, .04)), -17, .12)
make('miss', lambda: mix((L('impactMetal_light_001', st=-5), 0, 0), (L('notification-failure-knock'), -8, .02)), -20, .08)
make('roll', lambda: mix((L('foley-plastic-slide', b=.7, lp=2600), 0, 0), (L('mechanical-ratchet-light', b=.3, st=5), -10, 0)), -22, .06, .2)
make('perfect', lambda: mix((L('notification-success-flourish'), 0, 0), (L('shimmer-medium-sparkle'), -9, .05)), -17, .14, .3)
# 쉬는 시간
make('buy', lambda: mix((L('100-cash-register'), 0, 0), (L('money-coin-stack'), -6, .12), (L('notification-success-sparkle'), -9, .22)), -17, .1, .2)
make('meow', lambda: L('cat-1', b=1.2), -20, .1, .1); make('chime', lambda: L('chime-1', b=2), -23, .15, .5)
make('snack', lambda: mix((L('eat-1', b=.5), -3, 0), (L('notification-success-bubble'), 0, .28)), -19, .08); make('hint', lambda: mix((L('writing-pencil-tick'), 0, 0), (L('magic-1', b=.8), -7, .08)), -19, .1, .2)
make('guard', lambda: mix((L('forceField_002', b=.7), -5, 0), (L('impactBell_heavy_002', b=.9), -4, 0), (L('shimmer-short-bright'), -8, .1)), -17, .14, .3)
make('close_shop', lambda: mix((L('props-shop-bell'), 0, 0), (L('notification-success-chime'), -4, .2)), -18, .12, .3)
# 명진단: 단계가 오를수록 크고 길다 (1단계는 sharp)
make('star2', lambda: mix((L('boom-hit-strong', b=1.2), 0, 0), (L('094-slide-whistle', b=.5), -14, 0), (L('sting-bright-short'), -2, .14), (L('celebration-popper'), -8, .3)), -14, .15, .3)
make('star3', lambda: mix((L('riser-1s-strong', .45), -8, 0), (L('cinematic-thunder-big', b=1.7), -2, .42), (L('122-zap'), -8, .42), (L('sting-tech-short'), -3, .5)), -13.5, .14, .35)
make('star4', lambda: mix((L('matchstick-1', b=.5), -4, 0), (L('thrusterFire_001', b=1.1), -9, .15), (L('boom-drop-strong', b=1.4), -1, .3), (L('drum-1', b=.8), -5, .3), (L('sting-bold-long', b=2), -3, .42)), -13.5, .14, .4)
make('star5', lambda: mix((L('riser-1s-strong', .3), -7, 0), (L('celebration-fireworks', b=2.4), -3, .55), (L('boom-hit-strong', b=1.2), -1, .6), (L('sting-warm-long', b=2.2), -2, .62)), -13, .14, .5)
make('star6', lambda: mix((L('reverse-whoosh-medium-strong'), -7, 0), (L('impactGlass_heavy_000') if 'impactGlass_heavy_000' in F else L('031-glass-break', b=.7), -6, .5), (L('cinematic-metal-big', b=1.6), -4, .5), (L('shimmer-long-sparkle', b=2.2), -4, .55), (L('sting-airy-long', b=2.2), -2, .6)), -13, .16, .5)
make('star7', lambda: mix((L('drumroll-1', b=.8), -5, 0), (L('cinematic-slam-big', b=1.6), -3, .75), (L('notification-success-fanfare'), 0, .8), (L('celebration-confetti'), -5, .85), (L('celebration-applause-big', b=2.6), -11, .9)), -12.5, .14, .6)
make('star8', lambda: mix((L('riser-2s-strong', .9), -6, 0), (L('179-gong', b=2.8), -5, 1.0), (L('cinematic-slam-massive', b=2), -2, 1.0), (L('191-victory'), 0, 1.1), (L('celebration-fireworks', b=2.8), -7, 1.3), (L('celebration-applause-big', b=3), -9, 1.3), (L('shimmer-long-bright', b=2.5), -9, 1.2)), -12, .14, .8)
