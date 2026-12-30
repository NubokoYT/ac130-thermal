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
assert(active[1].tyre>.34 and active[1].tyre<.4 and active[1].pipe<.04)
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
 Hud.draw({draw_rect=noop,draw_rect_gradient=noop,draw_rect_outline=outline},{shift=0,noise={},vision=v,boxes=true},{{person=false,x=.5,y=.5,size=.1}},{},1800,1000,nil)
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
 local marks={{person=true,x=.3,y=.4,size=.1,mask=mask,pose={{.3,.4},{.3,.45}}},{person=true,x=.2,y=.2,size=.1},{person=false,x=.1,y=.1,size=.1,boxW=60,boxH=80}}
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
 assert(roof==(i==5))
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
local vision,grain,LEVELS=1,1,{{k=1}}
local t,freed,draws=0,0,0
local ui=setmetatable({canvas_create=function(w,h)return w end, canvas_update=function(id,b)assert(buffer.len(b)==id*id*4) return true end,canvas_destroy=function(id)freed+=1 end,canvas_draw=function(...) draws+=1 return true end},{__index=function() return function()return 1 end end})
local vise={time={clock=function()return t end},ui=ui}
local Sight={visible=function()return true end}
`+main.slice(main.indexOf('local Sensor='),main.indexOf('local function grainy()'))+`
local Aim={ZOOM={1,2,3,4},zoom=function(a,d)a.zoom=math.clamp(a.zoom+d,1,4)end}
`+main.slice(main.indexOf('local function stepZoom'),main.indexOf('local function look('))+`
local z={aim={zoom=1}}
for _,expected in {2,3,4,1} do stepZoom(z,1) assert(z.aim.zoom==expected) end
for _,expected in {4,3,2,1} do stepZoom(z,-1) assert(z.aim.zoom==expected) end
local tone,alpha
ui.draw_rect=function(x,y,w,h,r,g,b,a)
 if w==1920 and h==1080 then tone,alpha=r,a end
end
local f={track={marks={}}}
local v={pick=1,guns={{name="A",fill=0,short="1"}},zoom=4,zooms=4,vision="THERMAL WHT",height=300,heading=0,tilt=40,range=400,east=1,north=1,seconds=1,hour=1,minute=1,people=0,vehicles=0,noise={},shift=0,boxes=true}
local pose={}
for i=1,12 do pose[i]={.5+i*.001,.4+i*.003} end
local marks={{person=true,pose=pose,x=.5,y=.4,size=.08,mask=4}}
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
 c.t=tick/fps starts=0
 S.update(f,c,1.78,project,find,probe,result,true,function()end)
 assert(starts<=14 and #f.track.marks==151)
 local due={}
 for _,m in f.track.marks do
 if m.person and (m.thermalSlot+tick)%2==0 and S.visible(m,c.t) then Heat.enqueue(due,m,c.t) end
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
return '150 active 30/60 ticks passed'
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
return 'retry, block, expiry passed'
`,'fault',true)())

}
