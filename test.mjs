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
const z=read("ac130_gunship.luau").split("-- Temporary Z5")[1].split("local function zoomIndex")[1].split("local function look")[0]
console.log(await s.loadstring(`local Aim={ZOOM={1,2,3,4}}
local function zoomIndex`+z+`
for _,wrap in {true,false} do
 function Aim.zoom(a,d) a.zoom=if wrap then (a.zoom-1+d)%4+1 else math.clamp(a.zoom+d,1,4) end
 for _,dir in {1,-1} do
 local f={aim={zoom=1}}
 for i=1,15 do
 stepZoom(f,dir)
 assert(zoomIndex(f)==1+(i*dir)%5 and f.aim.zoom<=4)
 for _,base in {0,.35,.7} do
 local p=0
 for j=1,60 do p=testLens(f,1/60,base) assert(p>=base and p<1) end
 assert(math.abs((1-base)/(1-p)-(if zoomIndex(f)==5 then 1.6 else 1))<.001)
 end end end end
return "zoom tests passed"`,'zoom',true)())
const look=read("ac130_gunship.luau").split("local function look(f: Flight, dt: number)")[1].split("\nend\n")[0]
console.log(await s.loadstring(`
local SENS,sens,invert={1},1,false
local stick,connected,camera,delta=0,true,true,1
local vise={input={pad_connected=function() return connected end}}
local Aim={ZOOM={1,2,3,4},slow=function()return 1 end,follow=function()return delta,-delta,nil end,push=function(a,p,y) a.p+=p a.y+=y end}
local function axis()return stick end
local function vector()if camera then return {1,0,1} end end
local function zoomIndex`+z+`
local function look(f,dt)`+look+`
end
local function test(level,label,p)
local f={aim={zoom=math.min(level,4),p=0,y=0},inspect=level==5,t=1,mouse={notes={}}}
look(f,1/60)
assert(f.inputLabel==label and math.abs(f.aim.p-p)<.00001)
end
for i=1,4 do test(i,"MOUSE",1) end
stick=.04 test(5,"MOUSE",1.5)
stick=1 test(5,"STICK",.025)
connected=false test(5,"MOUSE",1.5)
invert=true test(5,"MOUSE",-1.5)
delta=0 test(5,nil,0)
camera=false test(5,"NO CAM",0)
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
