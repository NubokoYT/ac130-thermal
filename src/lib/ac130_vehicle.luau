-- B7.5. Cosmetic vehicle heat only. Keep separate from contact selection.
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
    r.running=ok and running==true
    local load=math.clamp(speed/21,0,1)
    local hot=if ok and running then .68+.32*load elseif not ok and speed>2 then .6 else 0
    local rolling=math.sqrt(load)
    -- Seed newly seen traffic partly warm. Use elapsed seconds for all fades.
    if dt>8 or r.pipe==nil then
        r.hot=hot*.65 r.tyre=rolling r.pipe=hot*.75
    else
        r.hot+=(hot-r.hot)*(1-math.exp(-dt/(if hot>r.hot then 3.5 else 18)))
        r.tyre+=(rolling-r.tyre)*(1-math.exp(-dt/(if rolling>r.tyre then 1 else 11)))
        r.pipe+=(hot-r.pipe)*(1-math.exp(-dt/(if hot>r.pipe then .8 else 4.5)))
    end
    r.at=at r.v=v r.fx=fx r.fy=fy r.visible=true
    -- One component lookup per tick at most. Freeze verified offsets in car space.
    for _=1,#parts do
        local i=r.nextPart
        r.nextPart=i%#parts+1
        if not r.points[i] and r.idx[i]~=-1 then locate(r,i,at,fx,fy,num,vec) break end
    end
end
-- Reuse the sensor falloff for heat gradients over the existing components.
function V.draw(track,ui,cam,t,aspect,project,w,h,white,boxes,glow)
    local soft=glow and ui.canvas_draw
    local function diffuse(x,y,d,temp,alpha)
        local tone=if white then temp else 1-temp
        return ui.canvas_draw(glow,x-d*.5,y-d*.5,d,d,tone,tone,tone,alpha)
    end
    local engines,wheels,known,estimated,outlets=0,0,0,0,0
    if owner~=track then return "" end
    for _,r in active do
        local dt=t-r.time
        if not r.car or not r.visible or dt<-.10 or dt>.32 or t-r.last>.56 then continue end
        local age=math.clamp(dt,-.08,.22)
        local x,y,z=r.at[1]+age*r.v[1],r.at[2]+age*r.v[2],r.at[3]+age*r.v[3]
        local u,b,deep=project(cam,{x,y,z},aspect)
        if not u or u<0 or u>1 or b<0 or b>1 or not deep or deep<=0 then continue end
        local scale=h/(2*deep*math.tan(math.rad(cam.fov)*.5))
        if scale<2 then continue end
        local fx,fy=r.fx,r.fy
        local fade=math.clamp((.32-dt)/.1,0,1)
        for i=2,5 do if r.points[i] then known+=1 end end
        local box=boxes and boxes[r.h]
        local cold=math.max(r.hot,r.tyre,r.pipe)<.04
        if fade<=0 or (cold and not box) then continue end
        -- Reproject both car axes every frame, sharing them across all components.
        local ax,ay=project(cam,{x+fx,y+fy,z},aspect)
        local bx,by=project(cam,{x+fy,y-fx,z},aspect)
        if not ax or not bx then continue end
        local dx,dy=(ax-u)*w,(ay-b)*h
        local rx,ry=(bx-u)*w,(by-b)*h
        local span=math.sqrt(rx*rx+ry*ry)
        local normal=math.abs(dx*ry-dy*rx)/math.max(span,.001)
        local width=math.clamp(.56*normal,.30*scale,.58*scale)
        local front,rear=r.points[2],r.points[4]
        local half=if front and rear then math.clamp(math.abs(front[2]-rear[2])*.5,.85,1.65) else 1.25
        local girth=if front then math.clamp(math.abs(front[1]),.62,1.02) else .83
        -- Approximate rounded body bounds from the projected wheelbase and track.
        -- Keep the higher-frequency mark centre, especially during a turn.
        if box then
            local length,side=half+.82,girth+.17
            local rise=math.sqrt(math.max(0,scale*scale-dy*dy-ry*ry))
            box.boxW=2*(length*math.abs(dx)+side*math.abs(rx))+.08*scale
            box.boxH=2*(length*math.abs(dy)+side*math.abs(ry))+1.42*rise+.08*scale
        end
        if cold then continue end
        for i=1,#parts do
            local motor=i==1
            local strength=if motor then r.hot elseif i==6 then r.pipe else r.tyre
            if strength<.04 or (not motor and scale<5) then continue end
            local p=r.points[i] or offsets[i]
            if not p then continue end
            -- Wheel estimates can sit outside narrow cars. Only paint measured hubs.
            if i>=2 and i<=5 and not r.points[i] then continue end
            local a,c=project(cam,{x+p[1]*fy+p[2]*fx,y-p[1]*fx+p[2]*fy,z+p[3]},aspect)
            if not a or a<0 or a>1 or c<0 or c>1 then continue end
            local cx,cy=a*w,c*h
            local tone=if motor then .74 elseif i==6 then .80 else .64
            if not white then tone=1-tone end
            local alpha=strength*fade
            if not r.points[i] then estimated+=1 alpha*=.74 elseif motor then engines+=1 elseif i==6 then outlets+=1 else wheels+=1 end
            if motor then
                -- A faint warm chassis under a diffuse engine bay and offset core.
                local body=if white then .54 else .46
                local mx,my=u*w,b*h
                local reach=half*.89
                ui.draw_line(mx-reach*dx,my-reach*dy,mx+reach*dx,my+reach*dy,body,body+.00002,body+.00004,alpha*.19,scale*girth*1.58)
                if soft and scale>=5 then
                    -- Feather across the projected bay. Keep the smaller, hotter
                    -- region near the block, even on rear-engined cars.
                    local sign=if p[2]>=0 then 1 else -1
                    local bay=math.min(scale*1.75,girth*scale*2.05)*(.97+.12*r.hot)
                    local ox,oy=cx-.12*sign*dx,cy-.12*sign*dy
                    if diffuse(ox,oy,bay,.65,alpha*.29) then
                        for side=-1,1,2 do
                            diffuse(ox+side*girth*.39*rx,oy+side*girth*.39*ry,bay*.66,.72,alpha*.20)
                        end
                        diffuse(cx,cy,bay*(.42+.18*r.hot),.76+.13*r.hot,alpha*.36)
                        continue
                    end
                end
                local spread=.86+.24*r.hot
                local radius=girth*.60*spread
                ui.draw_line(cx-radius*rx,cy-radius*ry,cx+radius*rx,cy+radius*ry,tone,tone+.00002,tone+.00004,alpha*.17,width*spread*1.78)
                local sign=if p[2]>=0 then 1 else -1
                local bias=math.clamp(p[1]*.4,-.10,.10)
                local sx,sy=cx+bias*rx,cy+bias*ry
                ui.draw_line(sx-radius*.36*rx-.36*sign*dx,sy-radius*.36*ry-.36*sign*dy,sx+radius*.23*rx+.20*sign*dx,sy+radius*.23*ry+.20*sign*dy,tone,tone+.00002,tone+.00008,alpha*.16,width*spread*1.12)
            elseif i==6 then
                if soft then
                    -- Residual pipe heat survives shutdown. Only a running
                    -- engine emits a plume, and only from a measured outlet.
                    if diffuse(cx,cy,scale*.37,.92,alpha*.77) then
                        if r.running then
                            local speed=math.sqrt(r.v[1]^2+r.v[2]^2)
                            local length=.22+.40*r.pipe/(1+.13*speed)
                            local strength=alpha/(1+.055*speed)
                            for n=1,3 do
                                local k=n/3
                                diffuse(cx-k*length*dx,cy-k*length*dy,scale*(.29+.43*k)*(.95+.16*r.pipe)/(1+.006*speed),.83-.16*k,strength*(.45-.39*k))
                            end
                        end
                        continue
                    end
                end
                -- Taper away from the outlet. Keep the plume short in moving traffic.
                if not r.running then continue end
                local tail=.16+.18*r.pipe/(1+.08*math.sqrt(r.v[1]^2+r.v[2]^2))
                ui.draw_line(cx+.04*dx,cy+.04*dy,cx-tail*dx,cy-tail*dy,tone,tone+.00002,tone+.00008,alpha*.30,scale*.21)
            else
                -- Screen-down points toward the near side on this level camera.
                -- Soften far wheels and tuck the glow under the arch.
                local side=if p[1]<0 then -1 else 1
                local near=math.clamp(side*ry/scale,-1,1)
                local exposure=math.clamp(.52+.76*near,.08,1)
                local inset=side*math.min(.10,math.abs(p[1])*.12)
                local wx,wy=cx-inset*rx,cy-inset*ry
                local extent=.115+.035*r.tyre
                ui.draw_line(wx-extent*dx,wy-extent*dy,wx+extent*dx,wy+extent*dy,tone,tone+.00002,tone+.00008,alpha*.32*exposure,scale*.27)
            end
        end
    end
    return string.format("  ENG %d WHL %d/%d EST %d EXH %d",engines,wheels,known,estimated,outlets)
end
return V
