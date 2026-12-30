#!/bin/bash
# 전체 그림 다시 만들기: FONT=jua.ttf OUT=폴더 PY=python3.13 ./all.sh 뒤에 pack.py
cd "$(dirname "$0")"; ./run.sh shop.py outdoor
( ./run.sh shop.py shop; ./run.sh shop.py logo; ./run.sh r_chars.py hero:wave hero:talk hero:happy {boy,girl,granny,uncle}:{worry,talk,happy,blink} ) &
( ./run.sh r_sprites.py {chain,crank,wheel,stool}:{rusty,broken,fixed} part:{bolt,parallel,taper,split} cut:{chain,crank,wheel,stool} oil:up oil:pour coin lock book awning hammer spanner pliers wood_bg; ./run.sh r_sprites.py {chain,crank,wheel,stool}:run ) &
wait
# 축용, 제어용
./run.sh r_sprites.py part:{shaft,bearing,coil,leaf} cut:{mill,scooter,saddle,truck} {mill,scooter,saddle,truck}:{rusty,broken,fixed} {mill,scooter,saddle,truck}:run
./run.sh r_sprites.py part:{block,disc} cut:{bike,moto} {bike,moto}:{rusty,broken,fixed} {bike,moto}:run
# 전동용
./run.sh r_sprites.py part:{friction,gear,belt,chain,cam,link} cut:{cake,clock,fan,rear,puppet,wiper} {cake,clock,fan,rear,puppet,wiper}:{rusty,broken,fixed} {cake,clock,fan,rear,puppet,wiper}:run
echo ALLDONE
