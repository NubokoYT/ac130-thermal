import {LuauState} from 'luau-web';import fs from 'node:fs';
const s=await LuauState.createAsync(),read=f=>fs.readFileSync(f,'utf8')
for(let file of process.argv.slice(2))s.loadstring(read(file),file,true)
console.log("compiled",process.argv.length-2)
const src=read('lib/ac130_vehicle.luau').replace(/return V\s*$/,'')
console.log(await s.loadstring(`local vise={native={handle_valid=function()return true end},joaat=function(n)return n end}
`+src+`
local track,list={},{}
for i=1,25 do table.insert(list,{h=i,far=i}) end
local running,hidden,speed=true,true,21
local function call(n) if n=="ENTITY::IS_ENTITY_OCCLUDED" then return true,hidden end
if n=="VEHICLE::IS_THIS_MODEL_A_CAR" then return true,true end return true,running end
local function vec(n,s,h,k)
 if k==-1 then return {0,speed,0} end
 if k==6 then return if h==2 then {0,0,0} else {.55,-2,-.25} end
 if k and k>0 then return offsets[k] end
 return {0,1,0} end
local idx={engine=1,wheel_lf=2,wheel_rf=3,wheel_lr=4,wheel_rr=5,exhaust=6}
local function num(n,s,h,k) if h==1 and k=="exhaust" then return -1 end return idx[k] end
local function draw(t,white)
 local count=0
 local info=V.draw(track,{draw_line=function(x,y,a,b,r,g,z,alpha,d)
 assert(alpha>=0 and alpha<=1 and d>0 and (r>.5)==white)
 count+=1 end},{fov=6},t,1.78,function(cam,p)return .5+p[1]/100,.5+p[2]/100,400 end,1920,1080,white)
 assert(count<=80)
 return info
end
for frame=0,900 do
 local t=frame/60
 if frame%15==0 then V.scan(track,list,t) end
 if frame==12 then hidden=false end
 if frame==240 then running=false speed=0 end
 V.tick(track,t,function()return "car" end,function()return {0,0,0} end,call,num,vec)
 local a=draw(t-.03,true)
 assert(a==draw(t-.03,false))
 if frame==230 then assert(active[1].hot>.65 and active[1].hot<1) assert(a=="  ENG 10 WHL 40/40 EST 0 EXH 8",a) end
end
assert(active[1].tyre>.34 and active[1].tyre<.4 and active[1].pipe>.06 and active[1].pipe<.11 and active[1].hot>.43 and active[1].hot<.55)
assert(draw(16,true)=="  ENG 0 WHL 0/0 EST 0 EXH 0")
return "vehicle tests passed"
`,'tests',true)())
const hud=read('lib/ac130_hud.luau').split('    if v.boxes then')[0]+'end\n'
console.log(await s.loadstring(hud+`
local function noop() end
for i,v in {"THERMAL WHT","THERMAL BLK","TV GREY","COLOR"} do
 local calls=0
 local pose={}
 for j=1,12 do pose[j]={.5+j*.001,.5+j*.002} end
 Hud.draw({draw_rect=noop,draw_rect_gradient=noop,draw_line=function(x,y,a,b,r) assert(r>0 and r<1) end},{shift=0,noise={},vision=v,boxes=true},{{person=true,slot=3,x=.5,y=.5,size=.06,pose=pose}},{},1920,1080,function(w) calls+=1 assert(w==(i==1)) end)
 assert(calls==(if i<=2 then 1 else 0))
end return "hud passed"`,'hud',true)())
const boxes=read('lib/ac130_hud.luau').split('    -- place:')[0]+'end\n'
console.log(await s.loadstring(boxes+`
local function noop() end
for i,v in {"THERMAL WHT","THERMAL BLK","TV GREY","COLOR"} do
 local width,height
 local function outline(x,y,w,h) width=w height=h end
 Hud.draw({draw_rect=noop,draw_rect_gradient=noop,draw_rect_outline=outline},{shift=0,noise={},vision=v,boxes=true},{{person=false,moving=true,x=.5,y=.5,size=.1},{person=false,moving=false,x=.3,y=.3,size=.15,boxW=30,boxH=50}},{},1800,1000,nil)
 if i<=2 then assert(height==nil) else assert(height==100 and width==125) end
end return "boxes passed"`,'boxes',true)())
const look=read("ac130_gunship.luau").split("local function look(f: Flight, dt: number)")[1].split("\nend\n")[0]
console.log(await s.loadstring(`
local SENS,sens,invert={1},1,false
local stick,connected,camera,delta=0,true,true,1
local vise={input={pad_connected=function() return connected end}}
local Aim={ZOOM={1,2,3,4},slow=function()return 1 end,follow=function()return delta,-delta,nil end,push=function(a,p,y) a.p+=p a.y+=y end}
local function axis()return stick end
local function vector()if camera then return {1,0,1} end end

local function look(f,dt)`+look+`
end
local function test(level,label,p)
local f={aim={zoom=level,p=0,y=0},t=1,mouse={notes={}}}
look(f,1/60)
assert(f.inputLabel==label and math.abs(f.aim.p-p)<.00001)
end
for i=1,4 do test(i,"MOUSE",1) end
stick=.04 test(4,"MOUSE",1)
stick=1 test(4,"STICK",.025)
connected=false test(4,"MOUSE",1)
invert=true test(4,"MOUSE",-1)
delta=0 test(4,nil,0)
camera=false test(4,"NO CAM",0)
return "mouse tests passed"`,'input',true)())
console.log(await s.loadstring(src+`
local track={}
owner=track
local r={h=1,time=1,last=1,car=true,visible=true,at={0,0,0},v={0,0,0},hot=0,pipe=0,tyre=0,points=offsets}
active={r}
local function project(c,p) return .5+p[1]*.01,.5+p[2]*.01,500 end
for i=0,90 do
 r.fx=math.sin(math.rad(i)) r.fy=math.cos(math.rad(i))
 local box={}
 V.draw(track,{}, {fov=11.42},1,1,project,1000,1000,true,{box})
 assert(box.boxW>18 and box.boxH>18)
 if i==0 then assert(box.boxH>box.boxW*1.8) end
 if i==90 then assert(box.boxW>box.boxH*1.8) end
end
return "box rotation passed"`,'rotation',true)())
for (const file of ['lib/ac130_hud.luau']){
const part=read(file).split('    if v.boxes then')[0]+'end\n'
console.log(await s.loadstring(part+`
local calls=0
local function noop()end
local marks={}
for i=1,96 do
 local pose={}
 for j=1,12 do pose[j]={.5+.005*math.sin(j+i),.45+j*.004} end
 table.insert(marks,{person=true,slot=i,x=.5,y=.5,size=.09,pose=pose})
end
Hud.draw({draw_rect=noop,draw_rect_gradient=noop,draw_line=function(...)calls+=1 end},{shift=0,noise={},vision="THERMAL WHT",boxes=false},marks,{},1920,1080,nil)
return calls`,'crowd',true)())}
console.log(await s.loadstring(boxes+`
for _,v in {"THERMAL WHT","THERMAL BLK"} do
 for mask=0,3 do
 local dots,boxes=0,0
 local function dot() dots+=1 end
 local function outline() boxes+=1 end
 local marks={{person=true,moving=true,x=.3,y=.4,size=.1,mask=mask,pose={{.3,.4},{.3,.45}}},{person=true,x=.2,y=.2,size=.1},{person=false,moving=true,x=.1,y=.1,size=.1,boxW=60,boxH=80},{person=false,moving=false,x=.2,y=.2,size=.1,boxW=60,boxH=80}}
 Hud.draw({draw_rect=dot,draw_rect_gradient=dot,draw_rect_outline=outline},{shift=0,noise={},vision=v,boxes=true},marks,{},1800,1000,nil)
 assert(boxes==(if mask==3 then 4 else 2))
 assert(dots-4==(if mask==3 then 6 else 0)) -- four fixed vignette gradients
 end
end return "partial visibility and car outlines passed"`,'partial',true)())
const seat=read('lib/ac130_sight.luau').split('        if cabin and')[1].split('        if r.roof then')[0]
console.log(await s.loadstring('local vise={native={handle_valid=function() return true end}}\n'+read('lib/ac130_cabin.luau').replace(/return Cabin\s*$/,'')+`
local cabin=Cabin.closed
local r,m,t={},{h=1,thermalSlot=1},0
local function check(seated,car,bike,conv,state,roof,expected)
 local function call(n)
 local values={["VEHICLE::IS_THIS_MODEL_A_BIKE"]=false,["PED::IS_PED_IN_ANY_VEHICLE"]=seated,["PED::GET_VEHICLE_PED_IS_IN"]=2,["ENTITY::GET_ENTITY_MODEL"]=44,["VEHICLE::IS_THIS_MODEL_A_CAR"]=car,["0x94C74948338D2A83"]=bike,["0x4393C2F18484220C"]=conv,["0xB0FD0B996326BA85"]=state,["0x1D786AA96BCE2FAF"]=roof}
 return values[n]~=nil,values[n]
 end
 t+=1
 if cabin and ${seat}
 assert(r.roof==expected)
end
check(true,true,false,false,nil,true,true)
check(nil,nil,nil,nil,nil,nil,true)
check(false,nil,nil,nil,nil,nil,false)
check(true,false,true,false,nil,true,false)
check(true,false,false,false,nil,true,true)
check(true,true,false,true,2,true,false)
check(true,true,false,true,1,true,true)
return "seat and roof transitions passed"`,'seat',true)())
console.log(await s.loadstring(src+`
local track={}
owner=track
local r={car=true,h=1,time=1,last=1,visible=true,at={0,0,0},v={0,0,0},hot=0,pipe=0,tyre=1,points={},fx=0,fy=1}
active={r}
local function project(c,p) return .5+p[1]*.01,.5+p[1]*.006+p[2]*.01,500 end
local a={}
local function render() V.draw(track,{draw_line=function(x,y,b,c,d,e,f,alpha) table.insert(a,alpha) end},{fov=11.42},1,1,project,1000,1000,true,nil) end
render() assert(#a==0)
r.points=offsets render() assert(#a==4 and a[1]<a[2] and a[3]<a[4])
return "measured wheel shading passed"`,'wheel',true)())
console.log(await s.loadstring('local vise={native={handle_valid=function()return true end}}\n'+read('lib/ac130_cabin.luau').replace(/return Cabin\s*$/,'')+`
for i=1,5 do
 local function call(n)
 local v={["PED::IS_PED_IN_ANY_VEHICLE"]=true,["PED::IS_PED_ON_ANY_BIKE"]=i==1,["0x94C74948338D2A83"]=i==2,["PED::GET_VEHICLE_PED_IS_IN"]=9,["ENTITY::GET_ENTITY_MODEL"]=54,["VEHICLE::IS_THIS_MODEL_A_CAR"]=i==5,["0x1D786AA96BCE2FAF"]=true}
 if i~=4 then v["VEHICLE::IS_THIS_MODEL_A_BIKE"]=i==3 end
 return v[n]~=nil,v[n]
 end
 local roof,unknown,rider=Cabin.closed(10,call)
 assert(roof==(i>=4))
 assert((rider==true)==(i<=3))
 if i==4 then assert(unknown) end
end return "rider priority, model fallback, missing alias, closed car passed"`,'bike',true)())
const sight=read('lib/ac130_sight.luau')
console.log(await s.loadstring(sight.replace(/return S\s*$/,'')+`
local m={h=1}
records={{m=m,rider=true,issued=1,checked=1,clear=true}}
assert(string.find(S.report(1),"BIKE 1/1"))
records[1].clear=false
assert(string.find(S.report(1),"BIKE 0/1"))
return "bike diagnostics passed"`,'stats',true)())

{
const s=await LuauState.createAsync(),read=f=>fs.readFileSync(f,'utf8')
for(let f of process.argv.slice(2))s.loadstring(read(f),f,true)
const main=read('ac130_gunship.luau'),hud=read('lib/ac130_hud.luau')
console.log(await s.loadstring(hud.slice(0,hud.lastIndexOf('return Hud'))+`
local native_tones=false
local vision,grain,LEVELS=1,1,{{k=1}}
local t,freed,draws=0,0,0
local ui=setmetatable({canvas_create=function(w,h)return w end, canvas_update=function(id,b)assert(buffer.len(b)==id*id*4) return true end,canvas_destroy=function(id)freed+=1 end,canvas_draw=function(...) draws+=1 return true end},{__index=function() return function()return 1 end end})
local vise={time={clock=function()return t end},ui=ui}
local Sight={visible=function()return true end}
`+main.slice(main.indexOf('local Sensor='),main.indexOf('local function grainy()'))+`
local Aim={ZOOM={1,2,3,4},zoom=function(a,d)a.zoom=math.clamp(a.zoom+d,1,4)end}
`+main.slice(main.indexOf('local function zoomIndex'),main.indexOf('local function look('))+`
local z={aim={zoom=1}}
for _,expected in {2,3,4,5,1} do stepZoom(z,1) assert(zoomIndex(z)==expected) end
for _,expected in {5,4,3,2,1} do stepZoom(z,-1) assert(zoomIndex(z)==expected) end
local tone,alpha,green,blue,orbit
ui.draw_text_px=function(x,y,w) if w=="ORBIT 635 M" then orbit=y end end
ui.draw_rect=function(x,y,w,h,r,g,b,a)
 if w==1920 and h==1080 then tone,alpha,green,blue=r,a,g,b end
end
local f={track={marks={}}}
local v={pick=1,guns={{name="A",fill=0,short="1"}},zoom=4,zooms=4,vision="THERMAL WHT",height=300,heading=0,tilt=40,range=400,east=1,north=1,seconds=1,hour=1,minute=1,people=0,vehicles=0,noise={},shift=0,boxes=true}
local pose={}
for i=1,12 do pose[i]={.5+i*.001,.4+i*.003} end
local marks={{person=true,moving=true,pose=pose,x=.5,y=.4,size=.08,mask=4}}
local function run()
 v.sensor=Sensor.frame(f,v.hour,v.zoom)
 Hud.draw(ui,v,marks,{},1920,1080)
end
Sensor.soft=false run() assert(draws==56)
local old=v.sensor.gain
v.hour=12 t=.1 vision=2 v.vision="THERMAL BLK" run() assert(draws==112 and v.sensor.gain>old and v.sensor.gain<old+.38)
local gain=v.sensor.gain
assert(v.sensor.refined and tone==0.625-0.033*gain and alpha==0.552+0.054*gain)
Sensor.refined=false run()
assert(tone==0.83-0.055*gain and alpha==0.50+0.105*gain)
vision=1 v.vision="THERMAL WHT" run()
local whiteTone,whiteAlpha=tone,alpha
Sensor.refined=true run()
assert(tone==whiteTone and alpha==whiteAlpha)
native_tones=true run() assert(alpha<whiteAlpha and alpha<0.55)
vision=2 v.vision="THERMAL BLK" run() assert(alpha<=0.35 and tone==0.42 and alpha<.19)
v.hour=3 v.radius=635 run()
assert(tone>green and green>blue and math.abs((tone-blue)*alpha*255-1.35)<.3 and orbit and orbit<300)
v.hour=12 run() assert(tone==green and tone==blue)
vision=1 v.vision="THERMAL WHT"
v.hour=3 run() assert(tone==green and tone==blue)
v.hour=12
Sensor.soft=true
local before=draws
run() assert(draws>before+56)
vision=2 v.vision="THERMAL BLK" before=draws run() assert(draws>before+56)
marks[1].mask=3 before=draws run() assert(draws==before+54)
marks[1].mask=4
local wrists=0
pose[5]={.49,.407} pose[8]={.517,.427}
ui.draw_line=function(x,y,u,v,r,g,b,a,d)
 if r==g and g==b and math.abs(a-.34)<.0001 and d>2 then
   if vision==1 then assert(r>.8 and r<.9) else assert(r>.1 and r<.2) end
   wrists+=1
 end
end
run() assert(wrists==2)
vision=1 v.vision="THERMAL WHT" run() assert(wrists==4)
pose[5]=pose[4] pose[8]=pose[7] run() assert(wrists==4)
ui.draw_line=function()end
vision=2 v.vision="THERMAL BLK"
marks[1].slot=1
run()
local d=draws
t+=.016 run()
local still=draws-d
d=draws
for i=1,12 do pose[i]={pose[i][1]+.002,pose[i][2]} end
t+=.016 run() assert(draws-d==still)
assert(v.sensor.lens==1)
v.zoom=1 t+=.016 run() assert(v.sensor.lens==0)
marks[1].mask=0 run() 
marks[1].mask=4 v.zoom=4
local count=0
ui.draw_rect_outline=function(x,y,w,h,r,g,b)
 if r==0.25 and g==1 then count+=1 assert(w>0 and h>0 and h<86.4) end
end
for i=2,150 do marks[i]=table.clone(marks[1]) marks[i].slot=i end
run() assert(count==150)
vision=1 v.vision="THERMAL WHT" run() assert(count==300)
ui.draw_rect_outline=function()end
draws=112
Sensor.enabled=false run() assert(not v.sensor and draws==112)
Sensor.enabled=true vision=3 v.vision="TV GREY" run() assert(not v.sensor)
Sensor.free() assert(freed==2)
ui.canvas_create=function()return nil end
vision=1 v.vision="THERMAL WHT" run() assert(v.sensor and not v.sensor.tile and draws==112)
return "passed"
`,'test',true)())

}

{
const s=await LuauState.createAsync()
console.log(await s.loadstring(fs.readFileSync('lib/ac130_vehicle.luau','utf8').split('return V\n')[0]+`
owner={}
local r={car=true,visible=true,time=1,last=1,at={0,0,0},v={0,0,0},fx=0,fy=1,hot=.85,tyre=0,pipe=.8,running=true,points={{0,1.3,.4},[6]={.5,-2,0}}}
active={r}
local function draw(white,glow)
local dots={}
local ui={draw_line=function()end,canvas_draw=function(id,x,y,w,h,c,g,b,a)
 assert(id==32 and a>0 and a<=1 and w>0 and c>=0 and c<=1)
 table.insert(dots,{x,y,c,a}) return true end}
V.draw(owner,ui,{fov=5},1,1,function(cam,p)return .5+p[1]/40,.5-p[2]/20,450 end,1920,1080,white,nil,glow)
return dots
end
local a,b=draw(true,32),draw(false,32)
assert(#a==8 and #b==8)
for i,d in a do assert(math.abs(d[3]+b[i][3]-1)<.0001) end
r.v={0,20,0}
assert(draw(true,32)[8][4]<a[8][4])
r.running=false assert(#draw(true,32)==5)
r.points[6]=nil assert(#draw(true,32)==4)
r.visible=false assert(#draw(true,32)==0)
r.visible=true assert(#draw(true,nil)==0)
return 'vehicle checks passed'
`,'cars',true)())

}

{
const s=await LuauState.createAsync()
console.log(await s.loadstring(`
local vise={native={handle_valid=function()return true end}}
local S=(function()
${fs.readFileSync('lib/ac130_sight.luau','utf8')}
end)()
local Heat=(function()
${fs.readFileSync('lib/ac130_heat.luau','utf8')}
end)()
local function project(c,p) return .5,.5 end
for _,fps in {30,60} do
local f={track={marks={{person=false}}},at={0,0,300},aim={range=400}}
local c={at=f.at,pitch=-1,yaw=0,fov=10}
local scan=0
local function find(_,_,_,_,n,list)
 assert(n==150)
 for i=1,n do list[i]={h=i+scan%2*25,scanPosition={0,0,0}} end
 scan+=1
end
local starts=0
local function probe() starts+=1 return c.t end
local function result(_,_,issued) return true,if (c.t-issued)*fps<2.5 then 1 else 2 end
local function num(_,_,_,tag) return if tag==31086 then 1 else 2 end
local function vec(_,_,_,idx) return {0,0,if idx==1 then .6 else 0} end
for tick=1,240 do
 c.t=tick/fps+(if tick>=100 then 0.4531-1/fps else 0) starts=0
 S.update(f,c,1.78,project,find,probe,result,true,function()end)
 assert(starts<=24 and #f.track.marks==151)
 local due={}
 for _,m in f.track.marks do
 if m.person and S.visible(m,c.t) then Heat.enqueue(due,m,c.t) end
 end
 Heat.refresh(due,c.t,num,vec)
 if tick>30 then
 assert(S.report(c.t):find("TRACK 150/150  CLEAR 150"))
 for _,m in f.track.marks do
 if m.person then assert(Heat.project(m,c.t-.060,m.at,c,1.78,project)) end
 end
 end
end
end
return '150 active 30/60 ticks with 453 ms stall passed'
`,'crowd',true)())

}

{
const s=await LuauState.createAsync()
console.log(await s.loadstring(`
local vise={native={handle_valid=function()return true end}}
local S=(function()
${fs.readFileSync('lib/ac130_sight.luau','utf8')}
end)()
local Heat=(function()
${fs.readFileSync('lib/ac130_heat.luau','utf8')}
end)()
local function project(c,p) return .5,.5 end
local m={h=1,person=true,seen=3,at={0,0,0}}
local f={track={marks={m}},at={0,0,300},aim={range=400}}
local c={at=f.at,pitch=-1,yaw=0,fov=10}
local function step(t,status,blocked,failStart)
 c.t=t
 S.update(f,c,1.78,project,function()end,function()return if failStart then 0 else 1 end,
 function(_,_,_,hit) buffer.writei32(hit,0,if blocked then 1 else 0) return true,status end,true,function()end)
 return S.visible(m,t)
end
assert(not step(0,2))
assert(step(.02,2))
assert(step(.11,2))
assert(step(.13,0))
assert(not step(.15,2,true))
assert(not step(.25,2))
assert(step(.27,2))
assert(step(.36,2,false,true))
for i=37,85 do step(i/100,0,false,true) end
assert(not S.visible(m,.85))
local function num(_,_,_,tag) return if tag==31086 then 1 else 2 end
local function vec(_,_,_,idx) return {0,0,if idx==1 then .6 else 0} end
local function miss()return nil end
Heat.sample(m,m.at,0,num,miss)
Heat.sample(m,m.at,.034,num,vec)
assert(Heat.offset(m,.034,1))
Heat.sample(m,m.at,.10,num,miss)
Heat.sample(m,m.at,.134,num,vec)
assert(Heat.project(m,.38,m.at,c,1.78,project))
assert(not Heat.project(m,.42,m.at,c,1.78,project))
f.track={marks={m}}
assert(not step(1,2))
assert(step(1.02,2))
assert(step(1.4731,2))
assert(not step(1.49,2,true))
f.track={marks={m}}
assert(not step(2,2))
assert(step(2.02,2))
assert(step(2.4731,0,false,true))
for i=1,55 do step(2.4731+i/100,0,false,true) end
assert(not S.visible(m,3.0231))
return 'stall recovery, immediate block and expiry passed' 
`,'fault',true)())

}

// water regression tests
{
const s=await LuauState.createAsync(),read=f=>fs.readFileSync(''+f+'.luau','utf8'),m=read('ac130_gunship')
console.log(await s.loadstring(`
local vise={joaat=function(k)return k end,native={handle_valid=function()return true end}}
local Cabin=(function()
${read('lib/ac130_cabin')}
end)()
local Sight=(function()
${read('lib/ac130_sight')}
end)()
${m.slice(m.indexOf('local function boxMotion'),m.indexOf('-- Remembers the camera'))}
for _,person in {true,false} do
 local b={person=person}
 for i=0,120 do boxMotion(b,{0,0,math.sin(i)},i/60) assert(not b.moving) end
 for i=1,30 do boxMotion(b,{i/60,0,0},2+i/60) end
 assert(b.moving)
 for i=1,30 do boxMotion(b,{.5,0,0},2.5+i/60) end
 assert(not b.moving)
end
local m={h=1,person=true,seen=2,at={0,0,0}}
local f={track={marks={m}},at={0,0,300},aim={range=670}}
local c={at=f.at,pitch=-1,yaw=0,fov=10}
local model,hidden="seashark",false
local function call(k,_,_,hit,point,normal,entity)
 if k=="SHAPETEST::GET_SHAPE_TEST_RESULT" then
 buffer.writei32(hit,0,if hidden then 1 else 0)
 buffer.writei32(entity,0,if hidden then 9 else 0)
 return true,2 end
 local data={["PED::IS_PED_IN_ANY_VEHICLE"]=true,["PED::GET_VEHICLE_PED_IS_IN"]=9,["ENTITY::GET_ENTITY_MODEL"]=model,["VEHICLE::IS_THIS_MODEL_A_BOAT"]=model=="cruiser",["PED::IS_PED_IN_ANY_BOAT"]=model=="fallback"}
 return data[k]~=nil,data[k]
end
for i=0,299 do
 c.t=i/60
 model=({"seashark","cruiser","cruiser","fallback","bus"})[i//60+1]
 hidden=i>=120 and i<180
 Sight.update(f,c,1.78,function()return .5,.5 end,function()end,function(_,_,a,b,d,x,y,z,flags,ignore) assert(ignore==1) return 1 end,call,true,function()end,function()return {0,0,0} end,Cabin.closed)
 if i%60>=20 then assert(Sight.visible(m,c.t)==(not hidden and model~="bus"),model) end
end
return "motion, jet ski, exposed/blocked boat, fallback and bus passed"
`,'89',true)())

}

// pad regression tests
{
const s=await LuauState.createAsync(),m=fs.readFileSync('ac130_gunship.luau','utf8')
function part(a,b){return m.slice(m.indexOf(a),m.indexOf(b,m.indexOf(a)))}
console.log(await s.loadstring(`
${part('local RADII =','local HEIGHTS =')}
${m.match(/local HEIGHTS = .*/)[0]}
local height,radius,menuUntil,panel,vision=2,4,-1,nil,1
local saved,labels,lb,button,locked,boxes={}, {},false,"",false,false
local function noop()end
local page={set_toggle=function(_,k,v) labels[k]=v end,set_label=function(_,id,t)labels[id]=t end}
local vise={storage={set=function(id,x)saved[id]=x end},time={clock=function()return 1 end},input={
pad_connected=function()return true end,pad_is_down=function(k)return k=="LB" and lb end,
pad_just_pressed=function(k)return k==button end,just_pressed=function()return false end,is_down=function()return false end}}
local rb,last=false,nil
vise.input.pad_is_down=function(k)return (k=="LB" and lb) or (k=="RB" and rb) end
local persist=vise.storage.set
local function pick(a,x,i)return table.find(a,x) or i end
local function get(k,d)return saved[k] or d end
${m.match(/local visual=.*/)[0].replaceAll('saved(', 'get(')}
local Sensor={enabled=true}
local Director={button=function(_,press)if press then return "recall" end end}
local say=noop
local function command(f,k) last=k if k=="lock" then locked=not locked end end
local Aim={ZOOM={1,2,3,4}}
${part('local function zoomIndex','local function stepZoom')}
${part('local flip_boxes =','local function command(f:').replaceAll('saved(', 'get(')}
${part('flipVisual=function','local function toggle()')}
${part('local function actions(f:', '-- Check the path')}
flip_boxes=function() boxes=not boxes end
local f={director={},guns={pick=1},aim={zoom=1},controls=false}
local function tap(k,b) button=k lb=b or false actions(f) buttons(f) end
local KEYS,key={"F3"},1
${part('local function controls()', 'local function screen(')}
local rows=controls()
assert(#rows==26 and rows[10][2]=="UP / DOWN" and rows[11][2]=="LEFT / RIGHT")
for _,row in rows do assert(row[1]~="N" and row[1]~="J" and row[1]~="K") end
local keyboard=""
vise.input.just_pressed=function(k)return k==keyboard end
vision=2
for _,k in {"N","J","K"} do keyboard=k tap("") assert(vision==2 and Sensor.enabled and not Sensor.soft and not Sensor.refined) end
keyboard="" vision=1
tap("A") assert(locked) tap("A") assert(not locked)
tap("A",true) assert(not locked and saved.hud_weight==3)
tap("B",true) assert(saved.hud_color==2)
tap("DPAD_RIGHT",true) assert(saved.hud_scale==125)
tap("DPAD_DOWN",true) assert(saved.hud_brightness==90)
for i=1,12 do tap("DPAD_RIGHT",true) tap("DPAD_DOWN",true) end
assert(saved.hud_scale==200 and saved.hud_brightness==50)
for i=1,12 do tap("DPAD_LEFT",true) tap("DPAD_UP",true) end
assert(saved.hud_scale==75 and saved.hud_brightness==100 and not f.controls)
for i=1,3 do tap("A",true) end
for i=1,2 do tap("B",true) end
assert(saved.hud_weight==2 and saved.hud_color==1 and last=="lock")
rb=true
assert(visual.clean and visual.optics and visual.instrument)
for _,v in {false,true} do
 tap("A",true) tap("B",true) tap("X",true) tap("Y",true)
 assert(visual.clean==v and visual.optics==v and visual.instrument==v)
 for _,k in {"labels89","texture89","clean89"} do assert(saved[k]==v and labels[k]==v) end
 assert(not boxes and not locked and f.guns.pick==1 and vision==1 and saved.hud_weight==2 and saved.hud_color==1)
end
for _,k in {"DPAD_UP","DPAD_RIGHT","DPAD_LEFT","DPAD_DOWN","RB"} do tap(k) tap(k,true) end
assert(last=="lock" and radius==4 and height==2 and saved.hud_brightness==100)
for _,left in {true,false} do for _,right in {true,false} do for _,down in {true,false} do
 lb=left rb=right button=if down then "DPAD_DOWN" else ""
 ${part('local togglePad=', 'if keyboard or togglePad')}
 assert(togglePad==(left and right and down))
end end end
rb=false
tap("R3") assert(boxes) tap("R3") assert(not boxes)
tap("L3") assert(f.controls) tap("L3") assert(not f.controls)
tap("DPAD_UP") assert(saved.height==450)
tap("DPAD_DOWN") assert(saved.height==300)
tap("DPAD_LEFT") assert(saved.radius==450)
tap("DPAD_RIGHT") assert(saved.radius==600 and labels.radius=="Circle: 600 m")
for _,k in {"DPAD_UP","DPAD_DOWN","DPAD_LEFT","DPAD_RIGHT"} do tap(k,true) assert(height==2 and radius==4) end
for i=1,10 do tap("DPAD_UP") tap("DPAD_RIGHT") end
assert(saved.height==600 and saved.radius==1200)
for i=1,10 do tap("DPAD_DOWN") tap("DPAD_LEFT") end
assert(saved.height==150 and saved.radius==150)
menuUntil=2
tap("A") tap("R3") tap("DPAD_UP") tap("DPAD_RIGHT") tap("L3")
assert(not locked and not boxes and height==1 and radius==1 and not f.controls)
return "Controller shortcuts, LB chords, limits, persistence and menu guard passed"
`,'pad',true)())

}

// burst regression tests
{
const s=await LuauState.createAsync(),src=fs.readFileSync('ac130_gunship.luau','utf8')
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
console.log(await s.loadstring(`
local now=0
local vise={time={clock=function()return now end}}
local Orbit={along=function(a,d,k)return {0,0,a[3]-k} end,distance=function(a,b)return math.abs(a[3]-b[3]) end}
local Guns={flight_time=function(g,d)return d/900 end}
local Marks={project=function(c,v)return .5,.5-v[3]/2500 end}
local queue={}
local function put() end
local function ray(f,start,dir,len,cb) assert(len>0) table.insert(queue,{start[3],len,cb}) end
local impacts=0
local function impact(f,s,p) assert(not s.hit and p[3]==0) s.hit=true impacts+=1 end
${part('local checks:', 'local function shoot(')}
${part('local function shells(', '-- The hidden character follows')}
${part('local function projectTracers','vise.ui.on_hud(')}
local total=0
for _,hz in {30,60} do
for _,delay in {0,.06,.2} do
for _,scenario in {"normal","short","deep","invalid"} do
 local f={aim={range=900},shells={},landed={},booms={},director={},notes=0}
 local n,peak,arrived=0,0,0
 impacts=0
 for i=1,12*hz do
  now=i/hz
  local q=queue queue={}
  for _,r in q do
   if scenario=="invalid" or (scenario=="short" and r[2]>330) then r[3]({0,0,0},"failed")
   elseif r[1]>=0 and r[1]<=r[2] then r[3]({0,0,0},"ground")
   else r[3]({0,0,0},"nothing hit") end
  end
  if i<=10*hz and i%(hz/30)==0 then
   local r={gun=1,t=0,time=1,born=now,from={0,0,if scenario=="deep" then 1300 else 900},dir={0,0,-1}}
   n+=1 table.insert(f.shells,r)
   checkRound(f,r,1000,function(p,k)r.to=p end)
  end
  shells(f,1/hz)
  local a={}
  projectTracers(f.shells,{},now-delay,1.78,a,true)
  projectTracers(f.landed,{},now-delay,1.78,a,true)
  peak=math.max(peak,#a)
  if i<10*hz then for _,p in a do if p[2]==.5 then arrived+=1 end end end
 end
 assert(#f.shells==0 and #f.landed==0 and #queue==0)
 if scenario=="invalid" then assert(impacts==0 and arrived==0 and peak>12)
 else assert(impacts==n and arrived>0 and peak>12,scenario.." "..impacts.." "..arrived) end
 total+=n
end end end
return total,"rounds across 24 sustained burst cases passed"
`,'burst',true)())

}

// mixed regression tests
{
const state=await LuauState.createAsync(),src=fs.readFileSync('ac130_gunship.luau','utf8')
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
console.log(await state.loadstring(`
local mode,power,menuUntil,panel,button,lb,now=3,1,-1,nil,"",false,1
local function noop()end
local vise={joaat=function(x)return x end,time={clock=function()return now end},input={
 pad_connected=function()return true end,just_pressed=function()return false end,
 pad_is_down=function(k)return k=="LB" and lb end,is_down=function()return false end,
 pad_just_pressed=function(k)return button==k end}}
local Director={cancel=function(d)d.film+=1 d.cut=nil d.waiting=nil d.showing=false end}
local Sound={later=noop,fired=noop}
local Orbit={forward=function()return {0,0,-1} end}
local Guns={SPEC={{kick=0},{kick=0},{kick=0}},POWER={1},scatter=function()return 0,0 end,flight_time=function()return 1 end,step=function(g,dt,on)return if on then 1 else 0 end}
local function axis()return 1 end
local function checkRound(f,r)r.to={0,0,0} end
local function long()return 1000 end
local function speak()end
local function zoomIndex()return 1 end
local function saved(_,x)return x end
local function pick(_,x,i)return i end
${part('local flip_boxes =','local function command(f:')}
${part('local function shoot(', 'local function impact(')}
local checks={}
local Marks={project=function(c,v)return .5,.5-v[3]/3000 end}
${part('local function projectTracers','vise.ui.on_hud(')}
for _,stage in {"off","waiting","cut","showing"} do
 mode=if stage=="off" then 1 else 3
 local d={film=1}
 local f={director=d,guns={pick=3},at={0,0,800},aim={range=800},nav={},hold=0,armed=true,shells={},shake=0,track={poses={}},mouse={}}
 shoot(f,.016)
 assert(#f.shells==1 and f.shells[1].gun==3)
 if stage=="cut" or stage=="showing" then d.waiting=nil d.cut={} end
 if stage=="showing" then d.showing=true f.armed=false end
 button="Y"
 ${part('    if not f.nav.move and not panel then\n        local previous=', '    local shift = steer')}
 shoot(f,.016)
 assert(f.guns.pick==1 and #f.shells==2 and f.shells[2].gun==1 and not d.cut and not d.showing and not d.waiting,stage)
 local a={}
 projectTracers(f.shells,{},now+.6,1.78,a,true)
 assert(#a==2 and a[2][3]==2)
 lb=true shoot(f,.016) assert(#f.shells==2)
 lb=false shoot(f,.016) assert(#f.shells==3)
end
local hides,frames=0,0
local function call(k) if string.find(k,"HIDE_HUD") then frames+=1 end end
local function game_hud() hides+=1 end
${part('local revealActions=', 'local function tick(')}
local f={hide_t=.3}
lb=true guardHud(f)
lb=false now+=.3 guardHud(f)
now+=.2 guardHud(f)
assert(hides==1 and frames==2)
return "mixed fire and HUD guard passed"
`,'mixed',true)())

}
