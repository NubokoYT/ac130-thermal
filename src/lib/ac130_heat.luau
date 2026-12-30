-- Pose samples belong to their tracking records and expire with them.
local Heat = {}
local cache = setmetatable({}, {__mode="k"})
local names = {"Head","Pelvis","L_UpperArm","L_Forearm","L_Hand","R_UpperArm","R_Forearm","R_Hand","L_Calf","L_Foot","R_Calf","R_Foot"}
local tags = {31086,11816,45509,61163,18905,40269,28252,57005,63931,14201,36864,52301}
function Heat.sample(m,at,t,num,vec)
    local c = cache[m]
    if not c then c={idx={},next=0} cache[m]=c end
    if t<c.next then return end
    c.next=t+0.046
    local p={}
    for i,name in names do
        local idx=c.idx[i]
        if not idx then
            if type(vise.joaat)=="function" then
                idx=num("ENTITY::GET_ENTITY_BONE_INDEX_BY_NAME","h,u32->i32",m.h,vise.joaat("SKEL_"..name))
            end
            if not idx or idx<=0 then idx=num("PED::GET_PED_BONE_INDEX","h,i32->i32",m.h,tags[i]) end
            if idx and idx>0 and idx<1024 then c.idx[i]=idx else c.idx[i]=-1 end
        end
        if c.idx[i]>0 then
            local v=vec("ENTITY::GET_WORLD_POSITION_OF_ENTITY_BONE","h,i32->v3",m.h,c.idx[i])
            if v then
                local x,y,z=v[1]-at[1],v[2]-at[2],v[3]-at[3]
                if x*x+y*y+z*z<4 then p[i]={x,y,z} end
            end
        end
    end
    if p[1] and p[2] then
        local d=0
        for i=1,3 do d+=(p[1][i]-p[2][i])^2 end
        if d>0.09 and d<1.6 then c.pose=p c.time=t c.misses=0 return end
    end
    -- Retry isolated misses before the old pose expires. Never advance c.time
    -- on failure. Back off for models without usable skeletons.
    c.misses=math.min(5,(c.misses or 0)+1)
    if c.misses>=2 or not c.pose then c.idx={} end
    c.next=t+math.min(0.60,0.032*2^(c.misses-1))
end
function Heat.offset(m,t,index)
    local c=cache[m]
    if c and c.pose and math.abs(t-c.time)<0.20 then return c.pose[index] end
    return nil
end
-- Only queue people with a fresh anchor. Oldest deadlines first within
-- each position-update cohort. New poses get the first available slots.
function Heat.enqueue(due,m,t)
    local c=cache[m]
    if not c or t>=c.next then table.insert(due,m) end
end
function Heat.refresh(due,t,num,vec)
    local limit=if #due>18 then math.min(32,18+math.ceil((#due-18)/2)) else 18
    if #due>limit then
        table.sort(due,function(a,b)
            local x,y=cache[a],cache[b]
            local u,v=if x then x.next else -1,if y then y.next else -1
            return if u==v then a.thermalSlot<b.thermalSlot else u<v
        end)
    end
    for i=1,math.min(limit,#due) do
        local m=due[i]
        Heat.sample(m,m.at,t,num,vec)
    end
end
-- Same projection as Marks.project, factoring out per-camera trigonometry.
function Heat.lens(cam,aspect)
    local sy,cy=math.sin(cam.yaw),math.cos(cam.yaw)
    local sp,cp=math.sin(cam.pitch),math.cos(cam.pitch)
    local sr,cr=math.sin(cam.roll),math.cos(cam.roll)
    local k=0.5/math.tan(math.rad(cam.fov)*0.5)
    return function(x,y,z)
        local f=cy*y-sy*x
        local d=cp*f+sp*z
        if d<1 then return nil,0 end
        local r,u=cy*x+sy*y,cp*z-sp*f
        local scale=k/d
        return 0.5+(cr*r-sr*u)*scale/aspect,0.5-(sr*r+cr*u)*scale
    end
end
function Heat.project(m,t,base,cam,aspect,project,lens)
    local c=cache[m]
    if not c or not c.pose or math.abs(t-c.time)>0.28 then return nil end
    local pts=table.create(13)
    if lens then
        local a,b,d=base[1]-cam.at[1],base[2]-cam.at[2],base[3]-cam.at[3]
        for i,v in c.pose do
            local x,y=lens(a+v[1],b+v[2],d+v[3])
            if x then pts[i]={x,y} end
        end
        return pts
    end
    for i,v in c.pose do
        local x,y=project(cam,{base[1]+v[1],base[2]+v[2],base[3]+v[3]},aspect)
        if x then pts[i]={x,y} end
    end
    return pts
end
return Heat
