-- B5.5. Cosmetic vehicle heat only. Keep separate from contact selection.
local V={}
local owner,records,active=nil,{},{}
local parts={{"engine","engineblock"},{"wheel_lf","veh_wheel_lf"},{"wheel_rf","veh_wheel_rf"},{"wheel_lr","veh_wheel_lr"},{"wheel_rr","veh_wheel_rr"},{"exhaust","exhaust_1","exhaust_2"}}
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
    elseif i==6 then
        -- Skip uncertain outlets rather than guessing behind every vehicle.
        if along>-.95 or math.abs(side)>1.25 or z>.35 or z<-.95 then
            r.idx[i]=-1
            return
        end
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
        r.pipe=nil r.model=model r.car=car==true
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
    local rolling=math.sqrt(load)
    -- Seed newly seen traffic partly warm. Use elapsed seconds for all fades.
    if dt>8 or r.pipe==nil then
        r.hot=hot*.65 r.tyre=rolling r.pipe=hot*.75
    else
        r.hot+=(hot-r.hot)*(1-math.exp(-dt/(if hot>r.hot then 3.5 else 10)))
        r.tyre+=(rolling-r.tyre)*(1-math.exp(-dt/(if rolling>r.tyre then 1 else 11)))
        r.pipe+=(hot-r.pipe)*(1-math.exp(-dt/(if hot>r.pipe then .8 else 3)))
    end
    r.at=at r.v=v r.fx=fx r.fy=fy r.visible=true
    -- One component lookup per tick at most. Freeze verified offsets in car space.
    for _=1,#parts do
        local i=r.nextPart
        r.nextPart=i%#parts+1
        if not r.points[i] and r.idx[i]~=-1 then locate(r,i,at,fx,fy,num,vec) break end
    end
end
-- Cross-car strips: longitudinal offset, half span and opacity.
local hood={{-.19,.40,.31},{0,.48,.48},{.19,.36,.26}}
function V.draw(track,ui,cam,t,aspect,project,w,h,white)
    local engines,wheels,known,estimated,outlets=0,0,0,0,0
    if owner~=track then return "" end
    for _,r in active do
        local dt=t-r.time
        if not r.visible or dt<-.10 or dt>.32 or t-r.last>.56 then continue end
        local age=math.clamp(dt,-.08,.22)
        local x,y,z=r.at[1]+age*r.v[1],r.at[2]+age*r.v[2],r.at[3]+age*r.v[3]
        local u,b,deep=project(cam,{x,y,z},aspect)
        if not u or u<0 or u>1 or b<0 or b>1 or not deep or deep<=0 then continue end
        local scale=h/(2*deep*math.tan(math.rad(cam.fov)*.5))
        if scale<2 then continue end
        local fx,fy=r.fx,r.fy
        local fade=math.clamp((.32-dt)/.1,0,1)
        for i=2,5 do if r.points[i] then known+=1 end end
        if fade<=0 or math.max(r.hot,r.tyre,r.pipe)<.04 then continue end
        -- Reproject both car axes every frame, sharing them across all components.
        local ax,ay=project(cam,{x+fx,y+fy,z},aspect)
        local bx,by=project(cam,{x+fy,y-fx,z},aspect)
        if not ax or not bx then continue end
        local dx,dy=(ax-u)*w,(ay-b)*h
        local rx,ry=(bx-u)*w,(by-b)*h
        local span=math.sqrt(rx*rx+ry*ry)
        local normal=math.abs(dx*ry-dy*rx)/math.max(span,.001)
        local width=math.clamp(.40*normal,.21*scale,.42*scale)
        for i=1,#parts do
            local motor=i==1
            local strength=if motor then r.hot elseif i==6 then r.pipe else r.tyre
            if strength<.04 or (not motor and scale<5) then continue end
            local p=r.points[i] or offsets[i]
            if not p then continue end
            local a,c=project(cam,{x+p[1]*fy+p[2]*fx,y-p[1]*fx+p[2]*fy,z+p[3]},aspect)
            if not a or a<0 or a>1 or c<0 or c>1 then continue end
            local cx,cy=a*w,c*h
            local tone=if motor then .74 elseif i==6 then .80 else .64
            if not white then tone=1-tone end
            local alpha=strength*fade
            if not r.points[i] then estimated+=1 alpha*=.74 elseif motor then engines+=1 elseif i==6 then outlets+=1 else wheels+=1 end
            if motor then
                local spread=.78+.52*r.hot
                for _,band in hood do
                    local sx,sy=cx+band[1]*spread*dx,cy+band[1]*spread*dy
                    local lx,ly=band[2]*spread*rx,band[2]*spread*ry
                    ui.draw_line(sx-lx,sy-ly,sx+lx,sy+ly,tone,tone+.00002,tone+.00004,alpha*band[3],width*spread)
                end
            elseif i==6 then
                ui.draw_line(cx-.15*dx,cy-.15*dy,cx+.05*dx,cy+.05*dy,tone,tone+.00002,tone+.00004,alpha*.54,scale*.19)
            else
                ui.draw_line(cx-.19*dx,cy-.19*dy,cx+.19*dx,cy+.19*dy,tone,tone+.00002,tone+.00004,alpha*.46,scale*.23)
            end
        end
    end
    return string.format("  ENG %d WHL %d/%d EST %d EXH %d",engines,wheels,known,estimated,outlets)
end
return V
