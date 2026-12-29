import sys; from chars import *
for a in sys.argv[1:]:
    who, mood = a.split(':'); big = mood == 'wave'; char_scene(440 if big else 360, 500 if big else 400, big); person(who, 'happy' if big else mood, big); render('char/%s_%s' % (who, mood), 80)
