-- B5.3. Cosmetic vehicle heat only. Keep separate from contact selection.
local V={}
local owner,records,active=nil,{},{}
local parts={{"engine","engineblock"},{"wheel_lf","veh_wheel_lf"},{"wheel_rf","veh_wheel_rf"},{"wheel_lr","veh_wheel_lr"},{"wheel_rr","veh_wheel_rr"}}
local offsets={{0,1.24,.46},{-.86,1.34,-.18},{.86,1.34,-.18},{-.86,-1.34,-.18},{.86,-1.34,-.18}}
function V.scan(track,list,t)
    if owner~=track then owner=track records={} end
    active={}
    for h,r in records do if t-r.last>12 then records[h]=nil end end
    local sorted=table.clone(list)
    table.sort(sorted,function(a,b) return a.far<b.far end)
    for _,item in sorted do
        local r=records[item.h]
        if not r then
            r={h=item.h,time=-100,idx={},nextPart=1,points={},hot=0,tyre=0}
            records[item.h]=r
        end
        r.last=t
        if r.car~=false then table.insert(active,r) end
        if #active>=10 then break end
    end
end
local function locate(r,i,at,fx,fy,num,vec)
    if type(vise.joaat)~="function" then return end
    local idx=r.idx[i]
    if not idx then
        for _,name in parts[i] do
            idx=num("ENTITY::GET_ENTITY_BONE_INDEX_BY_NAME","h,u32->i32",r.h,vise.joaat(name))
            if idx and idx>0 and idx<1024 then break end
            idx=nil
        end
        r.idx[i]=idx or -1
    end
    if not idx or idx<=0 then return end
    local p=vec("ENTITY::GET_WORLD_POSITION_OF_ENTITY_BONE","h,i32->v3",r.h,idx)
    if not p then return end
    local x,y,z=p[1]-at[1],p[2]-at[2],p[3]-at[3]
    local side,along=x*fy-y*fx,x*fx+y*fy
    if math.abs(z)>1.5 or math.abs(along)>3 then return end
    if i==1 then
        if math.abs(side)>.7 or math.abs(along)<.32 then return end
        z=math.clamp(z+.22,.28,.85)
    elseif math.abs(side)<.4 or math.abs(side)>1.5 or math.abs(along)<.54 then return end
    r.points[i]={side,along,z}
end
function V.tick(track,t,modelOf,atOf,call,num,vec)
    if owner~=track then return end
    local r=nil
    for _,a in active do
        if a.car~=false and t-a.last<.55 and t-a.time>=.075 and (not r or a.time<r.time) then r=a end
    end
    if not r then return end
    local h=r.h
    local dt=t-r.time
    r.time=t r.visible=false
    if not vise.native.handle_valid(h) then records[h]=nil r.car=false return end
    local model=modelOf(h)
    if not model then return end
    if r.model~=model then
        local ok,car=call("VEHICLE::IS_THIS_MODEL_A_CAR","u64->b",model)
        if not ok then return end
        r.model=model r.car=car==true
        r.idx={} r.points={} r.nextPart=1 dt=100
        if not r.car then return end
    end
    local valid,hidden=call("ENTITY::IS_ENTITY_OCCLUDED","h->b",h)
    if not valid or hidden~=false then return end
    local at=atOf(h)
    local dir=vec("ENTITY::GET_ENTITY_FORWARD_VECTOR","h->v3",h)
    if not at or not dir then return end
    local norm=math.sqrt(dir[1]^2+dir[2]^2)
    if norm<.65 then return end
    local fx,fy=dir[1]/norm,dir[2]/norm
    local v=vec("ENTITY::GET_ENTITY_VELOCITY","h,i32->v3",h,-1) or {0,0,0}
    local speed=math.sqrt(v[1]^2+v[2]^2)
    if speed>110 then return end
    local ok,running=call("VEHICLE::GET_IS_VEHICLE_ENGINE_RUNNING","h->b",h)
    local load=math.clamp(speed/21,0,1)
    local hot=if ok and running then .68+.32*load elseif not ok and speed>2 then .6 else 0
    if dt>8 then r.hot=hot r.tyre=load else
        r.hot+=(hot-r.hot)*(1-math.exp(-dt/(if hot>r.hot then 1.4 else 6)))
        r.tyre+=(load-r.tyre)*(1-math.exp(-dt/(if load>r.tyre then 1 else 4)))
    end
    r.at=at r.v=v r.fx=fx r.fy=fy r.visible=true
    -- One component lookup per tick at most. Freeze verified offsets in car space.
    for _=1,5 do
        local i=r.nextPart
        r.nextPart=i%5+1
        if not r.points[i] and r.idx[i]~=-1 then locate(r,i,at,fx,fy,num,vec) break end
    end
end
function V.draw(track,ui,cam,t,aspect,project,w,h,white)
    local engines,wheels,estimated=0,0,0
    if owner~=track then return "" end
    for _,r in active do
        local dt=t-r.time
        if not r.visible or dt<-.10 or dt>.32 or t-r.last>.56 or math.max(r.hot,r.tyre)<.04 then continue end
        local age=math.clamp(dt,-.08,.22)
        local x,y,z=r.at[1]+age*r.v[1],r.at[2]+age*r.v[2],r.at[3]+age*r.v[3]
        local u,b,deep=project(cam,{x,y,z},aspect)
        if not u or u<0 or u>1 or b<0 or b>1 or not deep or deep<=0 then continue end
        local scale=h/(2*deep*math.tan(math.rad(cam.fov)*.5))
        if scale<2 then continue end
        local fx,fy=r.fx,r.fy
        local fade=math.clamp((.32-dt)/.1,0,1)
        for i=1,5 do
            local motor=i==1
            local strength=if motor then r.hot else r.tyre
            if strength<.04 or (not motor and scale<5) then continue end
            local p=r.points[i] or offsets[i]
            local a,c=project(cam,{x+p[1]*fy+p[2]*fx,y-p[1]*fx+p[2]*fy,z+p[3]},aspect)
            if not a then continue end
            local len=if motor then .33 else .15
            local ex,ey=project(cam,{x+p[1]*fy+(p[2]+len)*fx,y-p[1]*fx+(p[2]+len)*fy,z+p[3]},aspect)
            if not ex then continue end
            local dx,dy=(ex-a)*w,(ey-c)*h
            local tone=if motor then .79 else .64
            if not white then tone=1-tone end
            local alpha=strength*fade*(if motor then .64 else .46)
            if not r.points[i] then estimated+=1 alpha*=.74 elseif motor then engines+=1 else wheels+=1 end
            ui.draw_line(a*w-dx,c*h-dy,a*w+dx,c*h+dy,tone,tone+.00002,tone+.00004,alpha,scale*(if motor then .90 else .30))
        end
    end
    return string.format("  ENG %d WHL %d EST %d",engines,wheels,estimated)
end
return V
